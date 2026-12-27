/** XP, levels and the tour: what carries over from one game to the next on this device. */
import type { Level } from '../game/bot';
import { CLASSIC, type Rules } from '../game/rules';
import { NO_TALLY, type Tally } from '../game/tally';
import type { AvatarId } from './players';

export interface Venue {
  id: string;
  name: string;
  blurb: string;
  level: Level;
  opponents: AvatarId[];
  limit: number;
  rules: Rules;
  /** The table colour while playing here. */
  felt: string;
}

const rules = (change: Partial<Rules> = {}): Rules => ({ ...CLASSIC, ...change });

export const TOUR: Venue[] = [
  { id: 'kitchen', name: 'The Kitchen Table', blurb: 'Learn the ropes against one friendly face.', level: 'easy', opponents: ['frog'], limit: 30, rules: rules(), felt: 'emerald' },
  { id: 'porch', name: 'The Back Porch', blurb: 'Two easygoing regulars and a warm evening.', level: 'easy', opponents: ['panda', 'frog'], limit: 40, rules: rules(), felt: 'walnut' },
  { id: 'cafe', name: 'Corner Café', blurb: 'They watch the pile here. So should you.', level: 'medium', opponents: ['fox', 'owl'], limit: 40, rules: rules(), felt: 'bordeaux' },
  { id: 'market', name: 'Night Market', blurb: 'Runs are on. Throw three in a row and get light.', level: 'medium', opponents: ['monkey', 'octopus', 'fox'], limit: 50, rules: rules({ runs: true }), felt: 'indigo' },
  { id: 'river', name: 'The Riverboat', blurb: 'Flip-flop jokers. One helps, two hurt.', level: 'medium', opponents: ['wolf', 'panda', 'monkey'], limit: 50, rules: rules({ jokers: true }), felt: 'sapphire' },
  { id: 'speakeasy', name: 'The Speakeasy', blurb: 'Sharp players, and everyone gets a last chance.', level: 'hard', opponents: ['cat', 'owl'], limit: 50, rules: rules({ lastTurn: true }), felt: 'crimson' },
  { id: 'penthouse', name: 'The Penthouse', blurb: 'Two decks, runs, and no mercy.', level: 'hard', opponents: ['unicorn', 'lion', 'cat'], limit: 60, rules: rules({ decks: 2, runs: true }), felt: 'amethyst' },
  { id: 'vault', name: 'The Vault', blurb: 'The final table. Beat five of the best.', level: 'hard', opponents: ['dragon', 'lion', 'wolf', 'cat', 'owl'], limit: 60, rules: rules({ decks: 2, runs: true, jokers: true, lastTurn: true }), felt: 'obsidian' },
];

export interface Progress {
  xp: number;
  /** Stars earned at each venue, 1 to 3. Missing means not yet won. */
  stars: Record<string, number>;
  /** The day of the last win, for the first-win bonus. */
  winDay: string;
  /** The last game counted, so reopening a result doesn't pay twice. */
  last: string;
}

const KEY = 'b10-progress';
const EMPTY: Progress = { xp: 0, stars: {}, winDay: '', last: '' };

export function progress(): Progress {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return EMPTY;
  }
}

/** XP needed to get from `level` to the next one. */
export const stepFor = (level: number) => 80 + 40 * level;

export function levelFor(xp: number) {
  let level = 1;
  let left = xp;
  while (left >= stepFor(level)) left -= stepFor(level++);
  return { level, into: left, step: stepFor(level) };
}

const RANK_NAMES = ['Newcomer', 'Dabbler', 'Regular', 'Card Sharp', 'Hustler', 'High Roller', 'Table Boss', 'Legend'];
export const rankName = (level: number) => RANK_NAMES[Math.min(RANK_NAMES.length - 1, Math.floor((level - 1) / 3))];

export const venueOpen = (index: number, stars: Record<string, number>) => index === 0 || !!stars[TOUR[index - 1].id];

/** One star for winning, one for never being caught, one for finishing on half the limit or less. */
export function starsFor(won: boolean, tally: Tally, score: number, limit: number) {
  if (!won) return 0;
  return 1 + (tally.caught === 0 ? 1 : 0) + (score <= limit / 2 ? 1 : 0);
}

export interface Finished {
  id: string;
  won: boolean;
  tally: Tally | undefined;
  score: number;
  limit: number;
  venue?: string;
  day: string;
}

export interface Reward {
  lines: [string, number][];
  gained: number;
  before: number;
  after: number;
  stars: number;
}

/** Works out what a finished game is worth. Pure, apart from what it is given. */
export function award(p: Progress, game: Finished): { progress: Progress; reward: Reward | null } {
  if (p.last === game.id) return { progress: p, reward: null };
  const t = { ...NO_TALLY, ...game.tally };
  const lines: [string, number][] = [['Game played', 20]];
  if (t.roundsWon) lines.push([`Rounds won × ${t.roundsWon}`, t.roundsWon * 10]);
  if (t.goodDeclares) lines.push([`Good declares × ${t.goodDeclares}`, t.goodDeclares * 10]);
  if (t.catches) lines.push([`Declarers caught × ${t.catches}`, t.catches * 15]);
  if (game.won) lines.push(['Victory', 60]);
  if (game.won && p.winDay !== game.day) lines.push(['First win of the day', 50]);

  const stars = game.venue ? starsFor(game.won, t, game.score, game.limit) : 0;
  const had = game.venue ? p.stars[game.venue] ?? 0 : 0;
  if (stars && !had) lines.push(['New venue cleared', 100]);
  if (stars > had) lines.push([`New stars × ${stars - had}`, (stars - had) * 30]);

  const gained = lines.reduce((sum, [, n]) => sum + n, 0);
  return {
    progress: {
      xp: p.xp + gained,
      stars: stars > had ? { ...p.stars, [game.venue!]: stars } : p.stars,
      winDay: game.won ? game.day : p.winDay,
      last: game.id,
    },
    reward: { lines, gained, before: p.xp, after: p.xp + gained, stars },
  };
}

export function recordProgress(game: Omit<Finished, 'day'>): Reward | null {
  const { progress: next, reward } = award(progress(), { ...game, day: new Date().toDateString() });
  if (reward) localStorage.setItem(KEY, JSON.stringify(next));
  return reward;
}
