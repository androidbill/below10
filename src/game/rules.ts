import { type Card, JOKERS, isJoker, rankOf, suitOf } from './cards';

/** Optional changes to the classic game, chosen before it starts. */
export interface Rules {
  decks: 1 | 2;
  runs: boolean;
  jokers: boolean;
  /** Whoever declares and wins adds nothing to their score. */
  freeWin: boolean;
  /** Declaring at 0 and winning gives everyone else 10 extra points. */
  zeroBonus: boolean;
  /** After a declare, everyone else gets one more turn before the hands are compared. */
  lastTurn: boolean;
  /** A declarer may double the stakes. Missing in rules saved earlier, which means off. */
  doubles?: boolean;
}

export const CLASSIC: Rules = { decks: 1, runs: false, jokers: false, freeWin: false, zeroBonus: false, lastTurn: false };
/** What every game in the app starts with. CLASSIC is the bare game underneath. */
export const STANDARD: Rules = { ...CLASSIC, runs: true, freeWin: true, zeroBonus: true, doubles: true, lastTurn: true };
export const RUN_MIN = 3;

export const maxPlayers = (rules: Rules = CLASSIC) => (rules.decks === 2 ? 8 : 6);

export function fullDeck(rules: Rules = CLASSIC): Card[] {
  const cards = Array.from({ length: 52 * rules.decks }, (_, i) => i);
  return rules.jokers ? [...cards, ...JOKERS] : cards;
}

export const isSet = (cards: Card[]) => cards.length > 0 && cards.every((c) => rankOf(c) === rankOf(cards[0]));

/** Three or more in a row in one suit. The Ace is low, so Q K A is not a run. */
export function isRun(cards: Card[]) {
  if (cards.length < RUN_MIN || cards.some(isJoker) || cards.some((c) => suitOf(c) !== suitOf(cards[0]))) return false;
  const ranks = cards.map(rankOf).sort((a, b) => a - b);
  return ranks.every((r, i) => i === 0 || r === ranks[i - 1] + 1);
}

export const isThrow = (cards: Card[], rules: Rules = CLASSIC) => isSet(cards) || (rules.runs && isRun(cards));

/** Whether tapping `card` should add it to what is already picked, rather than start again. */
export function joins(picked: Card[], card: Card, hand: Card[], rules: Rules = CLASSIC) {
  const all = [...picked, card];
  if (isSet(all)) return true;
  if (!rules.runs || all.some(isJoker) || all.some((c) => suitOf(c) !== suitOf(card))) return false;
  const ranks = all.map(rankOf);
  if (new Set(ranks).size !== ranks.length) return false;
  // Every rank between the ends must be in the hand, and the stretch long enough to throw.
  const held = new Set(hand.filter((c) => suitOf(c) === suitOf(card)).map(rankOf));
  let low = Math.min(...ranks);
  let high = Math.max(...ranks);
  for (let r = low; r <= high; r++) if (!held.has(r)) return false;
  while (held.has(low - 1)) low--;
  while (held.has(high + 1)) high++;
  return high - low + 1 >= RUN_MIN;
}
