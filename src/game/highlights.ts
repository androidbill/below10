/** The moment worth telling someone about, if a round had one. */
import { total } from './cards';
import type { RoundResult } from './engine';

export interface Highlight { title: string; note: string }

export function highlight(result: RoundResult, name: (id: string) => string): Highlight | null {
  const totals = Object.entries(result.hands).map(([id, hand]) => ({ id, sum: total(hand) }));
  const { declarer } = result;
  if (declarer === null) {
    const sorted = [...totals].sort((a, b) => a.sum - b.sum);
    return sorted.length > 1 && sorted[1].sum - sorted[0].sum === 1
      ? { title: 'Photo finish', note: `${name(sorted[0].id)} took it ${sorted[0].sum} to ${sorted[1].sum}` }
      : null;
  }
  const mine = totals.find((t) => t.id === declarer)!.sum;
  const best = totals.filter((t) => t.id !== declarer).sort((a, b) => a.sum - b.sum)[0];
  if (!best) return null;
  const margin = best.sum - mine;
  if (result.declarerBeaten) {
    if (result.doubled) return { title: 'Double trouble', note: `${name(declarer)} doubled the stakes and got caught` };
    if (margin === 0) return { title: 'Caught on a tie', note: `${name(best.id)} matched ${mine} exactly` };
    if (margin === -1) return { title: 'Caught by 1', note: `${name(best.id)} held ${best.sum} against ${mine}` };
    if (margin <= -5) return { title: 'Walked right into it', note: `Declared at ${mine} against a ${best.sum}` };
    return null;
  }
  if (result.doubled) return { title: 'Double down!', note: `${name(declarer)} raised the stakes and it paid` };
  if (mine === 0) return { title: 'Perfect zero', note: `${name(declarer)} declared with nothing to count` };
  if (margin === 1) return { title: 'Won by a whisker', note: `${mine} against ${best.sum}` };
  return null;
}
