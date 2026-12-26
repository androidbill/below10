import { botView, chooseAction } from '../game/bot';
import { type Format, type Game, apply, autoPlay, currentPlayer, newGame, nextRound } from '../game/engine';
import type { Backend } from './backend';
import { type Rules, maxPlayers } from '../game/rules';
import { type Meta, type Request, TURN_MS, paths, publicState, rematchVotes, seatsFrom } from './room';

export interface Host {
  start(): void;
  nextRound(): void;
  /** Starts again now with the bots and whoever has asked to play again. */
  rematch(): void;
  setFormat(format: Format): void;
  setRules(rules: Rules): void;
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

  const publish = () => {
    if (!state) return;
    const { game, deadline } = state;
    void backend.set(p.host, JSON.stringify(state));
    for (const player of game.players) {
      const cards = game.round.hands[player.id] ?? [];
      const mine = player.id === currentPlayer(game);
      const drawnFromPile = mine ? game.round.drawnFromPile : null;
      const drawn = mine ? game.round.drawn ?? null : null;
      void backend.set(`${p.hands}/${player.id}`, JSON.stringify({ cards, drawnFromPile, drawn }));
    }
    void backend.set(p.public, JSON.stringify(publicState(game, deadline)));
  };

  /** Applies a change, restarting the clock only when the turn passes to someone else. */
  const commit = (game: Game, freshClock = false) => {
    const sameTurn = !freshClock && state && currentPlayer(state.game) === currentPlayer(game);
    // Nobody is waiting on you in a game against bots, so it has no clock.
    const deadline = meta.bots ? 0 : sameTurn ? state!.deadline : backend.now() + (meta.turn ? meta.turn * 1000 : TURN_MS);
    state = { game, deadline };
    changedAt = backend.now();
    publish();
  };

  const begin = (waiting = seats) => {
    const table = waiting.slice(0, maxPlayers(meta.rules));
    if (table.length < 2) return;
    const version = state?.game.version ?? 0;
    meta = { ...meta, status: 'started' };
    void backend.set(p.meta, JSON.stringify(meta));
    commit(newGame(table, meta.format, Math.random, version, meta.rules, meta.limit), true);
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
      if (!state || state.game.status !== 'playing') return;
      const request = JSON.parse(json) as Request;
      if (request.v !== state.game.version) continue;
      try {
        commit(apply(state.game, playerId, request.action));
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
      if (backend.now() - changedAt < (watching ? 900 : 300)) return;
      commit(apply(game, id, chooseAction(botView(game), meta.bots)));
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
