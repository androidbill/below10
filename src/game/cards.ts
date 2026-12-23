/** A card is a number 0..51: suit * 13 + rank, where rank 0 is the Ace. */
export type Card = number;

export const SUITS = ['♠', '♥', '♦', '♣'] as const;
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

export const rankOf = (c: Card) => c % 13;
export const suitOf = (c: Card) => Math.floor(c / 13);
export const points = (c: Card) => Math.min(rankOf(c) + 1, 10);
export const total = (hand: Card[]) => hand.reduce((sum, c) => sum + points(c), 0);
export const label = (c: Card) => RANKS[rankOf(c)] + SUITS[suitOf(c)];

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
