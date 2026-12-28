/**
 * A card is a number. 0..51 are one deck: suit * 13 + rank, where rank 0 is the Ace.
 * 52..103 are a second deck in the same order, and 104..107 are jokers.
 */
export type Card = number;

export const SUITS = ['♠', '♥', '♦', '♣'] as const;
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

const FIRST_JOKER = 104;
export const JOKERS = [104, 105, 106, 107];
export const isJoker = (c: Card) => c >= FIRST_JOKER;

/** Jokers have a rank of their own (13), so they only ever match each other. */
export const rankOf = (c: Card) => (isJoker(c) ? 13 : c % 13);
export const suitOf = (c: Card) => (isJoker(c) ? -1 : Math.floor(c / 13) % 4);
/** A card on its own. Jokers count only as a group; see `jokerValue`. */
export const points = (c: Card) => (isJoker(c) ? 0 : Math.min(rankOf(c) + 1, 10));

/** What a number of jokers is worth together: an odd count lowers a hand, an even count raises it. */
export const JOKER_VALUES = [0, -1, 4, -6, 8];
export const jokerValue = (count: number) => JOKER_VALUES[count] ?? 0;

/** A hand's total, which never goes below zero. */
export const total = (hand: Card[]) =>
  Math.max(0, hand.reduce((sum, c) => sum + points(c), 0) + jokerValue(hand.filter(isJoker).length));

export const label = (c: Card) => (isJoker(c) ? 'Joker' : RANKS[rankOf(c)] + SUITS[suitOf(c)]);

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A random source that repeats itself for the same numbers, so a deal can be shared. */
export function seeded(...parts: number[]): () => number {
  let a = parts.reduce((h, n) => Math.imul(h ^ n, 0x9e3779b1) ^ (h >>> 15), 0x2545f491) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
