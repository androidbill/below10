import { type Card, points, rankOf, shuffle, total } from './cards';
import { type Action, type Game, DECLARE_MAX, TURNS_EACH, currentPlayer } from './engine';

export type Level = 'easy' | 'medium' | 'hard';
export const LEVELS: { id: Level; name: string }[] = [
  { id: 'easy', name: 'Easy' },
  { id: 'medium', name: 'Medium' },
  { id: 'hard', name: 'Hard' },
];

/** Exactly what a person in this seat could know. Bots are given nothing else. */
export interface BotView {
  hand: Card[];
  phase: 'draw' | 'throw';
  drawnFromPile: Card | null;
  pileTop: Card;
  /** Cards that have been face up in the discard pile. */
  discards: Card[];
  turnsLeft: number;
  /** In playing order, the next player first. `known` are cards seen being picked up. */
  others: { cards: number; known: Card[] }[];
}

export function botView(game: Game): BotView {
  const r = game.round;
  const me = currentPlayer(game);
  const after = [...r.order.slice(r.turn + 1), ...r.order.slice(0, r.turn)];
  return {
    hand: r.hands[me],
    phase: r.phase,
    drawnFromPile: r.drawnFromPile,
    pileTop: r.pile[r.pile.length - 1],
    discards: r.pile,
    turnsLeft: TURNS_EACH - Math.floor(r.turnsTaken / r.order.length),
    others: after.filter((id) => id !== me).map((id) => ({ cards: r.hands[id].length, known: r.known?.[id] ?? [] })),
  };
}

type Random = () => number;

/** Every whole set the hand can throw: all the cards of one rank together. */
function sets(hand: Card[], drawnFromPile: Card | null): Card[][] {
  const byRank = new Map<number, Card[]>();
  for (const c of hand) byRank.set(rankOf(c), [...(byRank.get(rankOf(c)) ?? []), c]);
  return [...byRank.values()].filter((s) => !(s.length === 1 && s[0] === drawnFromPile));
}

const without = (hand: Card[], cards: Card[]) => hand.filter((c) => !cards.includes(c));

/** The throw that leaves the fewest points, avoiding the rank the next player is collecting. */
function bestThrow(view: BotView, hand: Card[], drawnFromPile: Card | null) {
  const next = view.others[0];
  let best: { cards: Card[]; cost: number } | null = null;
  for (const cards of sets(hand, drawnFromPile)) {
    let cost = total(without(hand, cards));
    if (next?.known.some((k) => rankOf(k) === rankOf(cards[0]))) cost += 2;
    if (!best || cost < best.cost) best = { cards, cost };
  }
  return best!;
}

/** Cards whose whereabouts this player cannot know. */
function unseen(view: BotView): Card[] {
  const seen = new Set([...view.hand, ...view.discards, ...view.others.flatMap((o) => o.known)]);
  return Array.from({ length: 52 }, (_, i) => i).filter((c) => !seen.has(c));
}

/** Estimates the chance that someone ties or beats this hand, by dealing out the unseen cards. */
function riskOfBeingCaught(view: BotView, random: Random, trials = 200): number {
  const mine = total(view.hand);
  const pool = unseen(view);
  let caught = 0;
  for (let i = 0; i < trials; i++) {
    const cards = shuffle(pool, random);
    let at = 0;
    const beaten = view.others.some((o) => {
      let sum = total(o.known);
      for (let n = o.known.length; n < o.cards; n++) {
        // People throw high cards, so each card they hold leans low: the lower of two.
        const a = cards[at++ % cards.length];
        const b = cards[at++ % cards.length];
        sum += Math.min(points(a), points(b));
      }
      return sum <= mine;
    });
    if (beaten) caught++;
  }
  return caught / trials;
}

function shouldDeclare(view: BotView, level: Level, random: Random): boolean {
  const sum = total(view.hand);
  if (sum > DECLARE_MAX) return false;
  if (level === 'easy') return true;
  if (level === 'medium') return sum <= 6 || view.turnsLeft <= 2;
  // Getting caught costs a lot, so wait until it is very unlikely, unless time is nearly up.
  return sum <= 3 || riskOfBeingCaught(view, random) < (view.turnsLeft <= 2 ? 0.1 : 0.01);
}

export function chooseAction(view: BotView, level: Level, random: Random = Math.random): Action {
  if (view.phase === 'draw') {
    if (shouldDeclare(view, level, random)) return { type: 'declare' };
    const top = view.pileTop;
    let takePile = false;
    if (level === 'medium') {
      takePile = points(top) <= 3 || view.hand.some((c) => rankOf(c) === rankOf(top));
    } else if (level === 'hard') {
      // Take low cards and pairs, or whatever beats the average of what the deck might give.
      const pool = unseen(view);
      const fromDeck = pool.reduce((sum, c) => sum + bestThrow(view, [...view.hand, c], null).cost, 0) / Math.max(1, pool.length);
      takePile =
        points(top) <= 3 ||
        view.hand.some((c) => rankOf(c) === rankOf(top)) ||
        bestThrow(view, [...view.hand, top], top).cost < fromDeck;
    }
    return { type: 'draw', from: takePile ? 'pile' : 'deck' };
  }

  const options = sets(view.hand, view.drawnFromPile);
  if (level === 'easy') {
    const allowed = view.hand.filter((c) => c !== view.drawnFromPile);
    return { type: 'throw', cards: [allowed.reduce((a, b) => (points(b) > points(a) ? b : a))] };
  }
  if (level === 'medium') {
    const value = (s: Card[]) => total(s);
    return { type: 'throw', cards: options.reduce((a, b) => (value(b) > value(a) ? b : a)) };
  }
  return { type: 'throw', cards: bestThrow(view, view.hand, view.drawnFromPile).cards };
}
