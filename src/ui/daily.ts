/** The Daily Deal: everyone gets the same cards and opponents, once a day. */
import { CLASSIC, type Rules } from '../game/rules';
import type { BotId, SoloSetup } from '../net/solo';
import { dayNumber } from './day';

export const DAILY_ROUNDS = 3;

const TWISTS: { name: string; rules: Partial<Rules> }[] = [
  { name: 'Classic', rules: {} },
  { name: 'Runs', rules: { runs: true } },
  { name: 'Flip-flop jokers', rules: { jokers: true } },
  { name: 'Last chance', rules: { lastTurn: true } },
  { name: 'Zero declare', rules: { zeroBonus: true } },
  { name: 'Runs and jokers', rules: { runs: true, jokers: true } },
];
const CASTS: BotId[][] = [
  ['fox', 'owl', 'panda'], ['wolf', 'monkey', 'cat'], ['lion', 'octopus', 'frog'],
  ['dragon', 'unicorn', 'tiger'], ['cat', 'fox', 'monkey'],
];

export const twistFor = (day: number) => TWISTS[Math.abs(day - 1) % TWISTS.length];

export function dailySetup(day: number): SoloSetup {
  return {
    mode: 'daily',
    level: 'hard',
    bots: CASTS[Math.abs(day) % CASTS.length],
    format: 'match',
    rules: { ...CLASSIC, doubles: true, ...twistFor(day).rules },
    limit: 999,
    rounds: DAILY_ROUNDS,
    seed: day * 7919,
    venue: `daily-${day}`,
  };
}

export type Mark = '🟩' | '🟨' | '🟥';
export interface Daily {
  day: number;
  /** One per round finished. */
  marks: Mark[];
  result?: { score: number; place: number; of: number } | 'quit';
}

const KEY = 'b10-daily';

/** Today's attempt, if one has been started. */
export function daily(today = dayNumber()): Daily | null {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Daily | null;
  return saved && saved.day === today ? saved : null;
}
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? 'null') as Daily | null;
const save = (d: Daily) => localStorage.setItem(KEY, JSON.stringify(d));

export const startDaily = (day = dayNumber()) => save({ day, marks: [] });

/** Results are filed under the day the attempt began, even if midnight has passed since. */
export function markRound(roundNo: number, mark: Mark) {
  const d = stored();
  if (!d || d.result) return;
  d.marks[roundNo - 1] = mark;
  save(d);
}

export function finishDaily(result: NonNullable<Daily['result']>) {
  const d = stored();
  if (d && !d.result) save({ ...d, result });
}

export function dailyText(d: Daily, url: string) {
  const marks = d.marks.join('');
  const outcome = !d.result || d.result === 'quit' ? 'gave up' : `${d.result.score} pts · ${ordinal(d.result.place)} of ${d.result.of}`;
  return `Below 10 · Day ${d.day}\n${marks} ${outcome}\n${url}`;
}

export const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th'}`;
