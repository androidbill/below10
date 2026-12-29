import type { Level } from '../game/bot';
import type { Card } from '../game/cards';
import type { Tally } from '../game/tally';
import { type Action, type Format, type Game, type Move, type Player, type RoundResult, MIN_PLAYERS, SCORE_LIMIT, currentPlayer, declareMax, hasPerk, limitFor } from '../game/engine';
import type { Knockout } from '../game/night';
import type { Perk, Power } from '../game/perks';
import { CLASSIC, STANDARD, type Rules, maxPlayers } from '../game/rules';
import type { Backend } from './backend';
import { ROOM_WORDS } from './roomWords';

export const TURN_CHOICES = [30, 45, 60];
export const TURN_SECONDS = 45;
/** The usual length of a turn, when a room hasn't chosen another. */
export const TURN_MS = TURN_SECONDS * 1000;

/** `bots` is set for a solo game against the computer. */
export interface Meta { status: 'lobby' | 'started' | 'ended'; format: Format; bots?: Level; rules?: Rules; limit?: number; turn?: number; venue?: string;
  /** The Daily Deal or a Gauntlet fight, both against bots. */
  mode?: 'daily' | 'gauntlet'; seed?: number; rounds?: number; perks?: Record<string, Perk[]>;
  /** Seats that hide how many cards they hold every other turn. */
  veil?: string[];
  /** A night of games that knocks out the last player each time. */
  knockout?: boolean;
  /** What whoever comes last has to do. */
  stake?: string;
  /** Names the room's creator has given people, by seat. */
  names?: Record<string, string> }
/** `again` is the version of the finished game this player wants to replay. */
export interface Seat { name: string; joinedAt: number; bot?: boolean; again?: number }
/** What every player may see. Other hands appear only in `result`. */
export interface PublicState {
  version: number;
  status: Game['status'];
  format: Format;
  rules: Rules;
  limit: number;
  roundNo: number;
  turnId: string;
  turnNo: number;
  phase: 'draw' | 'throw';
  deadline: number;
  pileTop: Card;
  /** The cards of the latest throw, the top one last. */
  lastThrow: Card[];
  lastMover: string | null;
  moves: Record<string, Move>;
  /** Who has declared, while the others take their last turn. */
  declarer: string | null;
  doubled: boolean;
  rounds?: number;
  deckCount: number;
  /** `cards` is -1 while hidden. */
  players: (Player & { cards: number; limit: number; perks: Perk[] })[];
  result: RoundResult | null;
  winners: string[];
  tally: Record<string, Tally>;
  wins: Record<string, number>;
  crown?: string[];
  knockout?: Knockout;
}
export interface HandState {
  cards: Card[]; drawnFromPile: Card | null; drawn: Card | null;
  declareMax?: number;
  /** Powers that can be pressed right now. */
  powers?: Power[];
  peek?: { of: string; cards: Card[] } | null;
  /** The top of the deck, for whoever may see it. */
  next?: Card | null;
}

export function handState(game: Game, id: string): HandState {
  const r = game.round;
  const mine = id === currentPlayer(game);
  const powers = (['swap', 'redeal', 'peek'] as const).filter((p) =>
    mine && r.phase === 'draw' && hasPerk(game, id, p) && !r.used?.[id]?.includes(p) && (p !== 'redeal' || r.turnsTaken < r.order.length));
  return {
    cards: r.hands[id] ?? [],
    drawnFromPile: mine ? r.drawnFromPile : null,
    drawn: mine ? r.drawn ?? null : null,
    declareMax: declareMax(game, id),
    powers,
    peek: r.peek?.by === id ? { of: r.peek.of, cards: r.hands[r.peek.of] } : null,
    next: hasPerk(game, id, 'sight') ? r.deck[r.deck.length - 1] ?? null : null,
  };
}
/** What a player sends the host: a move, or a call for the next round. */
export type Request = { v: number; nonce: number } & ({ action: Action; next?: never } | { next: true; action?: never });

export const paths = (code: string) => {
  const root = `rooms/${code}`;
  return {
    root,
    hostId: `${root}/hostId`,
    created: `${root}/created`,
    meta: `${root}/meta`,
    players: `${root}/players`,
    online: `${root}/online`,
    public: `${root}/public`,
    hands: `${root}/hands`,
    host: `${root}/host`,
    actions: `${root}/actions`,
  };
};

export function publicState(game: Game, deadline: number, veil: string[] = []): PublicState {
  const r = game.round;
  const turnId = currentPlayer(game);
  return {
    version: game.version,
    status: game.status,
    format: game.format,
    rules: game.rules ?? CLASSIC,
    limit: game.limit ?? SCORE_LIMIT,
    roundNo: game.roundNo,
    turnId,
    turnNo: Math.floor(r.turnsTaken / r.order.length) + 1,
    phase: r.phase,
    deadline,
    pileTop: r.pile[r.pile.length - 1],
    lastThrow: (r.lastMover && r.moves?.[r.lastMover]?.threw) || [],
    lastMover: r.lastMover ?? null,
    moves: r.moves ?? {},
    declarer: r.declared ?? null,
    doubled: !!r.doubled,
    rounds: game.rounds,
    deckCount: r.deck.length,
    players: game.players.map((p) => ({
      ...p,
      cards: veil.includes(p.id) && game.status === 'playing' && Math.floor(r.turnsTaken / r.order.length) % 2 === 1 ? -1 : r.hands[p.id]?.length ?? 0,
      limit: limitFor(game, p.id),
      perks: game.perks?.[p.id] ?? [],
    })),
    result: game.result,
    winners: game.winners,
    tally: game.tally ?? {},
    wins: game.wins ?? {},
    crown: game.crown,
    knockout: game.knockout,
  };
}

/** Lobby seats in joining order. The house rules decide how many of them get to play. */
export function seatsFrom(children: Record<string, string>) {
  return Object.entries(children)
    .map(([id, json]) => ({ id, ...(JSON.parse(json) as Seat) }))
    .sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id));
}

/** Who at the table has asked to play the finished game again. Bots are always willing, so aren't counted. */
export function rematchVotes<T extends Seat & { id: string }>(seats: T[], version: number) {
  const people = seats.filter((s) => !s.bot);
  const ready = people.filter((s) => s.again === version);
  return { people, ready, everyone: ready.length === people.length && seats.length >= MIN_PLAYERS };
}

export async function voteAgain(backend: Backend, code: string, version: number) {
  const path = `${paths(code).players}/${backend.uid}`;
  const seat = await backend.get(path);
  if (seat) await backend.set(path, JSON.stringify({ ...(JSON.parse(seat) as Seat), again: version }));
}

async function takeSeat(backend: Backend, code: string, name: string) {
  const seat: Seat = { name, joinedAt: backend.now() };
  await backend.set(`${paths(code).players}/${backend.uid}`, JSON.stringify(seat));
}

export async function createRoom(backend: Backend, name: string, rules: Rules = STANDARD, limit = SCORE_LIMIT, turn = TURN_SECONDS, random = Math.random): Promise<string> {
  for (let attempt = 0; attempt < 40; attempt++) {
    const code = ROOM_WORDS[Math.floor(random() * ROOM_WORDS.length)];
    const p = paths(code);
    if (await backend.get(p.hostId)) {
      // The word has been used. The database only lets an old room be cleared away.
      await backend.set(p.root, null).catch(() => {});
      if (await backend.get(p.hostId)) continue;
    }
    await backend.set(p.hostId, backend.uid);
    await backend.stamp(p.created);
    await backend.set(p.meta, JSON.stringify({ status: 'lobby', format: 'match', rules, limit, turn } satisfies Meta));
    await takeSeat(backend, code, name);
    return code;
  }
  throw new Error('Could not find a free room code. Try again.');
}

export async function joinRoom(backend: Backend, code: string, name: string): Promise<void> {
  const p = paths(code);
  const metaJson = await backend.get(p.meta);
  if (!metaJson) throw new Error('No room with that code.');
  if (await backend.get(`${p.players}/${backend.uid}`)) return;
  const { status, rules } = JSON.parse(metaJson) as Meta;
  if (status === 'ended') throw new Error('That game has ended.');
  if (status !== 'lobby') throw new Error('That game has already started.');
  const taken = await new Promise<number>((resolve) => {
    let done = false;
    const stop = backend.watchChildren(p.players, (c) => {
      if (done) return;
      done = true;
      resolve(Object.keys(c).length);
      queueMicrotask(() => stop());
    });
  });
  if (taken >= maxPlayers(rules)) throw new Error('That room is full.');
  await takeSeat(backend, code, name);
}
