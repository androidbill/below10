import { type Card, RANKS, label, rankOf } from '../game/cards';
import type { Move } from '../game/engine';

const NAMES: Record<string, string> = { A: 'Aces', J: 'Jacks', Q: 'Queens', K: 'Kings' };
const COUNT = ['', '', 'a pair of', 'three', 'four'];

export function cardsInWords(cards: Card[]): string {
  if (cards.length === 1) return label(cards[0]);
  const rank = RANKS[rankOf(cards[0])];
  return `${COUNT[cards.length] ?? cards.length} ${NAMES[rank] ?? `${rank}s`}`;
}

export function moveInWords(move: Move): string {
  const got = move.took === null ? 'Drew' : `Took ${label(move.took)}`;
  return move.threw.length ? `${got} · threw ${cardsInWords(move.threw)}` : got === 'Drew' ? 'Drew a card' : got;
}
