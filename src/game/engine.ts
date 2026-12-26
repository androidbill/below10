import { type Card, points, rankOf, shuffle, total } from './cards';
import { CLASSIC, type Rules, fullDeck, isSet, isThrow, maxPlayers } from './rules';

export const HAND_SIZE = 7;
export const DECLARE_MAX = 9;
export const PENALTY = 20;
export const ZERO_BONUS = 20;
export const SCORE_LIMIT = 50;
export const TURNS_EACH = 12;
export const MIN_PLAYERS = 2;

import { NO_TALLY, type Tally } from './tally';

export type Format = 'match' | 'single';
export type Action =
  | { type: 'declare' }
  | { type: 'draw'; from: 'deck' | 'pile' }
  /** The last card listed ends up on top of the discard pile. */
  | { type: 'throw'; cards: Card[] };

export interface Player { id: string; name: string; score: number; eliminated: boolean }

/** What a player did on their latest turn, as far as everyone could see. */
export interface Move { from: 'deck' | 'pile'; took: Card | null; threw: Card[] }

export interface Round {
  order: string[];
  turn: number;
  turnsTaken: number;
  phase: 'draw' | 'throw';
  drawnFromPile: Card | null;
  /** The card taken this turn, from either place. Private to its holder. */
  drawn: Card | null;
  moves: Record<string, Move>;
  lastMover: string | null;
  /** Who has declared, while the others take their last turn. */
  declared?: string | null;
  /** Cards each player was seen taking from the pile and still holds. */
  known: Record<string, Card[]>;
  hands: Record<string, Card[]>;
  deck: Card[];
  pile: Card[];
}

export interface RoundResult {
  declarer: string | null;
  declarerBeaten: boolean;
  winners: string[];
  hands: Record<string, Card[]>;
  added: Record<string, number>;
}

export interface Game {
  version: number;
  /** Missing in games saved before house rules existed. */
  rules?: Rules;
  /** The match total: going over it puts a player out. Missing means the usual 50. */
  limit?: number;
  format: Format;
  players: Player[];
  roundNo: number;
  starter: string;
  status: 'playing' | 'roundOver' | 'matchOver';
  round: Round;
  result: RoundResult | null;
  winners: string[];
  tally?: Record<string, Tally>;
  /** Games won by each player since this table first sat down. */
  wins?: Record<string, number>;
}

type Random = () => number;

function deal(order: string[], rules: Rules, random: Random): Round {
  const deck = shuffle(fullDeck(rules), random);
  const hands: Record<string, Card[]> = {};
  for (const id of order) hands[id] = deck.splice(0, HAND_SIZE);
  return { order, turn: 0, turnsTaken: 0, phase: 'draw', drawnFromPile: null, drawn: null, moves: {}, lastMover: null, known: {}, hands, deck, pile: [deck.pop()!] };
}

/** Seat order of the players still in, beginning with `starter`. */
function orderFrom(players: Player[], starter: string): string[] {
  const ids = players.filter((p) => !p.eliminated).map((p) => p.id);
  const at = Math.max(0, ids.indexOf(starter));
  return [...ids.slice(at), ...ids.slice(0, at)];
}

export function newGame(
  seats: { id: string; name: string }[],
  format: Format,
  random: Random = Math.random,
  version = 0,
  rules: Rules = CLASSIC,
  limit = SCORE_LIMIT,
): Game {
  if (seats.length < MIN_PLAYERS || seats.length > maxPlayers(rules)) throw new Error(`Need 2 to ${maxPlayers(rules)} players`);
  const players = seats.map((s) => ({ id: s.id, name: s.name, score: 0, eliminated: false }));
  const starter = players[Math.floor(random() * players.length)].id;
  return {
    version: version + 1, rules, limit, format, players, roundNo: 1, starter, status: 'playing',
    round: deal(orderFrom(players, starter), rules, random), result: null, winners: [],
  };
}

export function nextRound(game: Game, random: Random = Math.random): Game {
  if (game.status !== 'roundOver') throw new Error('Round is not over');
  const seat = game.players.findIndex((p) => p.id === game.starter);
  const after = [...game.players.slice(seat + 1), ...game.players.slice(0, seat + 1)];
  const starter = after.find((p) => !p.eliminated)!.id;
  return {
    ...game, version: game.version + 1, roundNo: game.roundNo + 1, starter, status: 'playing',
    round: deal(orderFrom(game.players, starter), game.rules ?? CLASSIC, random), result: null,
  };
}

export const currentPlayer = (game: Game) => game.round.order[game.round.turn];

function finishRound(game: Game, declarer: string | null): Game {
  const { order, hands } = game.round;
  const totals: Record<string, number> = {};
  for (const id of order) totals[id] = total(hands[id]);

  const others = order.filter((id) => id !== declarer);
  const declarerBeaten = declarer !== null && others.some((id) => totals[id] <= totals[declarer]);
  let winners: string[];
  if (declarer !== null && !declarerBeaten) {
    winners = [declarer];
  } else {
    const low = Math.min(...others.map((id) => totals[id]));
    winners = others.filter((id) => totals[id] === low);
  }

  const added: Record<string, number> = {};
  for (const id of order) added[id] = totals[id] + (declarerBeaten && id === declarer ? PENALTY : 0);

  if (declarer !== null && !declarerBeaten) {
    if (game.rules?.freeWin) added[declarer] = 0;
    if (game.rules?.zeroBonus && totals[declarer] === 0) for (const id of others) added[id] += ZERO_BONUS;
  }

  const players = game.players.map((p) => {
    if (!(p.id in added)) return p;
    const score = p.score + added[p.id];
    return { ...p, score, eliminated: game.format === 'match' && score > (game.limit ?? SCORE_LIMIT) };
  });

  let status: Game['status'] = 'roundOver';
  let matchWinners: string[] = [];
  if (game.format === 'single') {
    status = 'matchOver';
    matchWinners = winners;
  } else {
    const alive = players.filter((p) => !p.eliminated);
    if (alive.length <= 1) {
      status = 'matchOver';
      if (alive.length === 1) matchWinners = [alive[0].id];
      else {
        const last = players.filter((p) => order.includes(p.id));
        const best = Math.min(...last.map((p) => p.score));
        matchWinners = last.filter((p) => p.score === best).map((p) => p.id);
      }
    }
  }

  const tally = { ...game.tally };
  for (const id of order) {
    const t = { ...NO_TALLY, ...tally[id] };
    t.rounds++;
    if (winners.includes(id)) t.roundsWon++;
    if (declarerBeaten && winners.includes(id)) t.catches++;
    if (id === declarer && declarerBeaten) t.worstCatch = Math.max(t.worstCatch, added[id]);
    if (id === declarer && declarerBeaten) t.caught++;
    if (id === declarer && !declarerBeaten) {
      t.goodDeclares++;
      t.bestDeclare = Math.min(t.bestDeclare ?? totals[id], totals[id]);
    }
    tally[id] = t;
  }
  const wins = { ...game.wins };
  if (status === 'matchOver') for (const id of matchWinners) wins[id] = (wins[id] ?? 0) + 1;

  return {
    ...game, players, status, tally, wins, winners: matchWinners,
    result: { declarer, declarerBeaten, winners, hands, added },
  };
}

/** Moves on to the next last turn, passing over anyone with no cards left to improve. */
function lastTurnAfter(game: Game, from: number): Game {
  const { order, hands, declared } = game.round;
  let turn = (from + 1) % order.length;
  while (order[turn] !== declared && !hands[order[turn]].length) turn = (turn + 1) % order.length;
  return order[turn] === declared ? finishRound(game, declared!) : { ...game, round: { ...game.round, turn } };
}

/** Takes the top of the deck, first rebuilding it from the discard pile if it is empty. */
function takeFromDeck(round: Round, random: Random): { card: Card; round: Round } {
  let { deck, pile } = round;
  if (deck.length === 0) {
    deck = shuffle(pile.slice(0, -1), random);
    pile = pile.slice(-1);
  }
  if (deck.length === 0) throw new Error('The deck is empty');
  return { card: deck[deck.length - 1], round: { ...round, deck: deck.slice(0, -1), pile } };
}

export function apply(game: Game, playerId: string, action: Action, random: Random = Math.random): Game {
  if (game.status !== 'playing') throw new Error('No round in play');
  if (playerId !== currentPlayer(game)) throw new Error('Not your turn');
  const round = game.round;
  const hand = round.hands[playerId];
  const version = game.version + 1;

  if (action.type === 'declare') {
    if (round.phase !== 'draw') throw new Error('Declare before drawing');
    if (total(hand) > DECLARE_MAX) throw new Error('Your hand is too high to declare');
    if (round.declared) throw new Error('Someone has already declared');
    if (!game.rules?.lastTurn) return finishRound({ ...game, version }, playerId);
    return lastTurnAfter({ ...game, version, round: { ...round, declared: playerId } }, round.turn);
  }

  if (action.type === 'draw') {
    if (round.phase !== 'draw') throw new Error('You already drew');
    let next = round;
    let card: Card;
    if (action.from === 'pile') {
      card = round.pile[round.pile.length - 1];
      next = { ...round, pile: round.pile.slice(0, -1), drawnFromPile: card };
    } else {
      const taken = takeFromDeck(round, random);
      card = taken.card;
      next = { ...taken.round, drawnFromPile: null };
    }
    const t = { ...NO_TALLY, ...game.tally?.[playerId] };
    return {
      ...game, version,
      tally: action.from === 'pile' ? { ...game.tally, [playerId]: { ...t, fromPile: t.fromPile + 1 } } : game.tally,
      round: {
        ...next, phase: 'throw', drawn: card,
        moves: { ...round.moves, [playerId]: { from: action.from, took: next.drawnFromPile, threw: [] } },
        hands: { ...round.hands, [playerId]: [...hand, card] },
        known: action.from === 'pile' ? { ...round.known, [playerId]: [...(round.known?.[playerId] ?? []), card] } : round.known,
      },
    };
  }

  if (round.phase !== 'throw') throw new Error('Draw a card first');
  let cards = action.cards;
  if (cards.length === 0 || new Set(cards).size !== cards.length) throw new Error('Choose cards to throw');
  if (!cards.every((c) => hand.includes(c))) throw new Error('You do not hold that card');
  if (!isThrow(cards, game.rules)) throw new Error('Those cards cannot go together');
  // A run is laid down in order, leaving its highest card on top.
  if (!isSet(cards)) cards = [...cards].sort((a, b) => rankOf(a) - rankOf(b));
  if (cards.length === 1 && cards[0] === round.drawnFromPile) throw new Error('You just took that card');

  const after: Round = {
    ...round,
    hands: { ...round.hands, [playerId]: hand.filter((c) => !cards.includes(c)) },
    pile: [...round.pile, ...cards],
    turn: (round.turn + 1) % round.order.length,
    turnsTaken: round.turnsTaken + 1,
    phase: 'draw',
    drawnFromPile: null,
    drawn: null,
    moves: { ...round.moves, [playerId]: { ...round.moves?.[playerId]!, threw: cards } },
    lastMover: playerId,
    known: { ...round.known, [playerId]: (round.known?.[playerId] ?? []).filter((c) => !cards.includes(c)) },
  };
  const mine = { ...NO_TALLY, ...game.tally?.[playerId] };
  const moved: Game = {
    ...game, version, round: after,
    tally: { ...game.tally, [playerId]: { ...mine, biggestThrow: Math.max(mine.biggestThrow, cards.length) } },
  };
  const up = after.order[after.turn];
  // The last turns end when play gets back to whoever declared, however many turns have been taken.
  if (after.declared) return lastTurnAfter(moved, round.turn);
  if (after.turnsTaken >= TURNS_EACH * after.order.length) return finishRound(moved, null);
  if (after.hands[up].length === 0) {
    // An empty hand declares itself.
    if (!game.rules?.lastTurn) return finishRound(moved, up);
    return lastTurnAfter({ ...moved, round: { ...after, declared: up } }, after.turn);
  }
  return moved;
}

/** Plays a turn for someone who ran out of time. Never declares. */
export function autoPlay(game: Game, random: Random = Math.random): Game {
  const id = currentPlayer(game);
  let g = game;
  if (g.round.phase === 'draw') {
    const canDeck = g.round.deck.length > 0 || g.round.pile.length > 1;
    g = apply(g, id, { type: 'draw', from: canDeck ? 'deck' : 'pile' }, random);
  }
  const allowed = g.round.hands[id].filter((c) => c !== g.round.drawnFromPile);
  const highest = allowed.reduce((a, b) => (points(b) > points(a) ? b : a));
  return apply(g, id, { type: 'throw', cards: [highest] }, random);
}
