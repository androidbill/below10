import { botView, chooseAction } from '../game/bot';
import { type Format, type Game, apply, autoPlay, currentPlayer, newGame, nextRound } from '../game/engine';
import type { Backend } from './backend';
import { type Rules, maxPlayers } from '../game/rules';
import { type Meta, type Request, TURN_MS, handState, paths, publicState, rematchVotes, seatsFrom } from './room';
import { seeded, shuffle } from '../game/cards';
import { type Knockout, afterGame } from '../game/night';

export interface Host {
  start(): void;
  nextRound(): void;
  /** Starts again now with the bots and whoever has asked to play again. */
  rematch(): void;
  setFormat(format: Format): void;
  setRules(rules: Rules): void;
  setKnockout(on: boolean): void;
  setStake(stake: string): void;
  /** An empty name goes back to the player's own. */
  rename(id: string, name: string): void;
  setLimit(limit: number): void;
  setTurn(seconds: number): void;
  stop(): void;
}

/** The host's device holds the full game, deals, and checks every move. */
export async function runHost(backend: Backend, code: string): Promise<Host> {
  const p = paths(code);
  const saved = await backend.get(p.host);
  let state: { game: Game; deadline: number } | null = saved ? JSON.parse(saved) : null;
  let meta: Meta = JSON.parse((await backend.get(p.meta))!);
  let seats: ReturnType<typeof seatsFrom> = [];

  let changedAt = 0;
  /** Extra time before a bot draws, so call-outs don't cover its turn. */
  let hold = 0;

  const publish = () => {
    if (!state) return;
    const { game, deadline } = state;
    void backend.set(p.host, JSON.stringify(state));
    for (const player of game.players) void backend.set(`${p.hands}/${player.id}`, JSON.stringify(handState(game, player.id)));
    void backend.set(p.public, JSON.stringify(publicState(game, deadline, meta.veil)));
  };

  /** Applies a change, restarting the clock only when the turn passes to someone else. */
  const commit = (game: Game, freshClock = false) => {
    const sameTurn = !freshClock && state && currentPlayer(state.game) === currentPlayer(game);
    // Nobody is waiting on you in a game against bots, so it has no clock.
    const deadline = meta.bots ? 0 : sameTurn ? state!.deadline : backend.now() + (meta.turn ? meta.turn * 1000 : TURN_MS);
    const { declared, lastMover, moves, turnsTaken } = game.round;
    hold = turnsTaken === 0 && !lastMover && !declared ? 2000 // the deal
      : declared && !state?.game.round.declared ? 2200 // "declares!"
      : !sameTurn && lastMover && (moves[lastMover]?.threw.length ?? 0) > 1 ? 1200 // "Pair!"
      : 0;
    state = { game, deadline };
    changedAt = backend.now();
    publish();
  };

  /** Bots have feelings about what just happened. */
  const botsReact = (before: Game, after: Game) => {
    const bots = seats.filter((s) => s.bot);
    const send = (id: string | undefined, e: string) => {
      if (id) setTimeout(() => void backend.set(`${p.online}/${id}`, JSON.stringify({ e, t: backend.now() })), 700);
    };
    const any = (not?: string | null) => {
      const others = bots.filter((b) => b.id !== not);
      return others[Math.floor(Math.random() * others.length)]?.id;
    };
    const result = after.status !== 'playing' && before.status === 'playing' ? after.result : null;
    if (result?.declarer) {
      const byBot = bots.some((b) => b.id === result.declarer);
      if (result.declarerBeaten) {
        send(any(result.declarer), '😂');
        if (byBot) send(result.declarer, '😭');
      } else if (Math.random() < 0.6) send(byBot ? result.declarer : any(), byBot ? '🔥' : '👏');
    } else if ((after.round.lastMover === backend.uid) && (after.round.moves[backend.uid]?.threw.length ?? 0) > 2 && before.round.turn !== after.round.turn) {
      send(any(), '😮');
    }
  };

  /** Carries the night on, or starts a new one once there's a champion. */
  const nextKnockout = (last: Game | null, ids: string[]): Knockout => {
    const stands = last && afterGame(last);
    if (stands && !stands.champion) {
      const { entrants } = last.knockout!;
      // Latecomers watch until the next night.
      const out = [...stands.out, ...ids.filter((id) => !entrants.includes(id) && !stands.out.includes(id))];
      if (ids.filter((id) => !out.includes(id)).length >= 2) return { entrants, out };
    }
    return { entrants: ids, out: [] };
  };

  const begin = (waiting = seats) => {
    // Who gets a seat goes by who joined first; where they sit is drawn afresh every game.
    const table = shuffle(waiting.slice(0, maxPlayers(meta.rules)), meta.seed === undefined ? Math.random : seeded(meta.seed, 99));
    if (table.length < 2) return;
    const version = state?.game.version ?? 0;
    meta = { ...meta, status: 'started' };
    void backend.set(p.meta, JSON.stringify(meta));
    const { seed, rounds, perks } = meta;
    const last = state?.game.status === 'matchOver' ? state.game : null;
    const knockout = meta.knockout ? nextKnockout(last, table.map((s) => s.id)) : undefined;
    // A knockout is always played as matches.
    const format = knockout ? 'match' : meta.format;
    commit({ ...newGame(table, format, Math.random, version, meta.rules, meta.limit, { seed, rounds, perks, crown: last?.winners, knockout }), wins: state?.game.wins }, true);
  };

  const rematch = () => {
    if (state?.game.status !== 'matchOver') return;
    const { version } = state.game;
    // Against bots there is no vote, so everyone at the table carries on.
    begin(meta.bots ? seats : seats.filter((s) => s.bot || s.again === version));
  };

  const stopSeats = backend.watchChildren(p.players, (c) => {
    seats = seatsFrom(c);
    // A bot game has no lobby to wait in.
    if (meta.bots && !state) begin();
    // Once everyone still seated wants another game, deal it.
    if (!meta.bots && state?.game.status === 'matchOver' && rematchVotes(seats, state.game.version).everyone) rematch();
  });
  const stopActions = backend.watchChildren(p.actions, (requests) => {
    for (const [playerId, json] of Object.entries(requests)) {
      if (!state) return;
      try {
        const request = JSON.parse(json) as Request;
        if (request.v !== state.game.version) continue;
        // Anyone at the table may move things on once a round is over.
        if (request.next) {
          if (state.game.status === 'roundOver' && state.game.players.some((x) => x.id === playerId)) commit(nextRound(state.game), true);
          continue;
        }
        if (state.game.status !== 'playing') continue;
        const before = state.game;
        commit(apply(before, playerId, request.action));
        if (meta.bots) botsReact(before, state.game);
      } catch (error) {
        console.warn('Refused move', error);
      }
    }
  });

  const clock = setInterval(() => {
    if (state?.game.status !== 'playing') return;
    const { game, deadline } = state;
    const id = currentPlayer(game);
    if (meta.bots && seats.some((s) => s.id === id && s.bot)) {
      // A pause long enough to follow, shorter once only bots are left in the round.
      const watching = game.round.order.includes(backend.uid);
      if (backend.now() - changedAt < (watching ? 900 + (game.round.phase === 'draw' ? hold : 0) : 300)) return;
      // With a shared deal, the bots make the same choices for everyone who plays the same way.
      const random = game.seed === undefined ? Math.random : seeded(game.seed, game.roundNo, game.version, 7);
      commit(apply(game, id, chooseAction(botView(game), meta.bots, random)));
      botsReact(game, state!.game);
    } else if (deadline && backend.now() > deadline) {
      commit(autoPlay(game), true);
    }
  }, 100);

  // After a reload the saved game resumes with a full turn on the clock.
  if (state) commit(state.game, true);

  return {
    start: () => begin(),
    rematch,
    nextRound: () => { if (state?.game.status === 'roundOver') commit(nextRound(state.game), true); },
    setFormat: (format) => {
      meta = { ...meta, format };
      void backend.set(p.meta, JSON.stringify(meta));
    },
    setKnockout: (knockout) => {
      meta = { ...meta, knockout };
      void backend.set(p.meta, JSON.stringify(meta));
    },
    rename: (id, name) => {
      const { [id]: _, ...names } = meta.names ?? {};
      meta = { ...meta, names: name ? { ...names, [id]: name } : names };
      void backend.set(p.meta, JSON.stringify(meta));
    },
    setStake: (stake) => {
      meta = { ...meta, stake };
      void backend.set(p.meta, JSON.stringify(meta));
    },
    setRules: (rules) => {
      meta = { ...meta, rules };
      void backend.set(p.meta, JSON.stringify(meta));
    },
    setLimit: (limit) => {
      meta = { ...meta, limit };
      void backend.set(p.meta, JSON.stringify(meta));
    },
    setTurn: (turn) => {
      meta = { ...meta, turn };
      void backend.set(p.meta, JSON.stringify(meta));
    },
    stop: () => {
      clearInterval(clock);
      stopSeats();
      stopActions();
    },
  };
}
