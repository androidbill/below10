import { type Card, RANKS, isJoker, label, rankOf } from '../game/cards';
import type { Move } from '../game/engine';

const NAMES: Record<string, string> = { A: 'Aces', J: 'Jacks', Q: 'Queens', K: 'Kings' };
const COUNT = ['', '', 'a pair of', 'three', 'four', 'five', 'six', 'seven', 'eight'];

export function cardsInWords(cards: Card[]): string {
  if (cards.length === 1) return isJoker(cards[0]) ? 'a Joker' : label(cards[0]);
  if (cards.every(isJoker)) return `${cards.length} Jokers`;
  if (cards.some((c) => rankOf(c) !== rankOf(cards[0]))) {
    const run = [...cards].sort((a, b) => rankOf(a) - rankOf(b));
    return `a run ${label(run[0])} to ${label(run[run.length - 1])}`;
  }
  const rank = RANKS[rankOf(cards[0])];
  return `${COUNT[cards.length] ?? cards.length} ${NAMES[rank] ?? `${rank}s`}`;
}

export function moveInWords(move: Move): string {
  const got = move.took === null ? 'Drew' : `Took ${label(move.took)}`;
  return move.threw.length ? `${got} · threw ${cardsInWords(move.threw)}` : got === 'Drew' ? 'Drew a card' : got;
}
