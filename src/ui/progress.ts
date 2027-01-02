/** XP, levels, missions and the tour: what carries over from one game to the next on this device. */
import type { Level } from '../game/bot';
import { seeded, shuffle } from '../game/cards';
import type { Perk } from '../game/perks';
import { dayNumber } from './day';
import { STANDARD, type Rules } from '../game/rules';
import { NO_TALLY, type Tally } from '../game/tally';
import type { BotId } from '../net/solo';

export interface Venue {
  id: string;
  name: string;
  blurb: string;
  level: Level;
  opponents: BotId[];
  limit: number;
  rules: Rules;
  /** The table colour while playing here. */
  felt: string;
  /** A lone opponent with a twist. */
  boss?: { perks: Perk[]; veil?: boolean; twist: string };
}

const rules = (change: Partial<Rules> = {}): Rules => ({ ...STANDARD, ...change });

export const TOUR: Venue[] = [
  { id: 'kitchen', name: 'The Kitchen Table', blurb: 'Learn the ropes against one friendly face.', level: 'easy', opponents: ['frog'], limit: 30, rules: rules(), felt: 'emerald' },
  { id: 'porch', name: 'The Back Porch', blurb: 'Two easygoing regulars and a warm evening.', level: 'easy', opponents: ['panda', 'frog'], limit: 40, rules: rules(), felt: 'walnut' },
  { id: 'cafe', name: 'Corner Café', blurb: 'They watch the pile here. So should you.', level: 'medium', opponents: ['fox', 'owl'], limit: 40, rules: rules(), felt: 'bordeaux' },
  { id: 'market', name: 'Night Market', blurb: 'A crowded table. Throw three in a row and get light.', level: 'medium', opponents: ['monkey', 'octopus', 'fox'], limit: 50, rules: rules({ runs: true }), felt: 'indigo' },
  { id: 'river', name: 'The Riverboat', blurb: 'Flip-flop jokers. One helps, two hurt.', level: 'medium', opponents: ['wolf', 'panda', 'monkey'], limit: 50, rules: rules({ jokers: true }), felt: 'sapphire' },
  { id: 'speakeasy', name: 'The Speakeasy', blurb: 'Two sharp players who miss very little.', level: 'hard', opponents: ['cat', 'owl'], limit: 50, rules: rules({ lastTurn: true }), felt: 'crimson' },
  { id: 'penthouse', name: 'The Penthouse', blurb: 'Two decks and no mercy.', level: 'hard', opponents: ['unicorn', 'lion', 'cat'], limit: 60, rules: rules({ decks: 2, runs: true }), felt: 'amethyst' },
  { id: 'vault', name: 'The Vault', blurb: 'The final table. Beat five of the best.', level: 'hard', opponents: ['dragon', 'lion', 'wolf', 'cat', 'owl'], limit: 60, rules: rules({ decks: 2, runs: true, jokers: true, lastTurn: true }), felt: 'obsidian' },
  { id: 'magician', name: "The Magician's Parlour", blurb: 'Boss. The Magician may declare at 12.', level: 'hard', opponents: ['octopus'], limit: 40, rules: rules({ doubles: true }), felt: 'indigo', boss: { perks: ['reach'], twist: 'Declares at 12 or less' } },
  { id: 'phantom', name: 'The Phantom Room', blurb: 'Boss. Every other turn, you cannot count the cards.', level: 'hard', opponents: ['wolf'], limit: 40, rules: rules({ runs: true, doubles: true }), felt: 'obsidian', boss: { perks: ['armor'], veil: true, twist: 'Hides the card count, and pays half when caught' } },
  { id: 'den', name: "The Dragon's Den", blurb: 'Final boss. Long reach, thick skin and deep pockets.', level: 'hard', opponents: ['dragon'], limit: 50, rules: rules({ runs: true, jokers: true, lastTurn: true, doubles: true }), felt: 'crimson', boss: { perks: ['reach', 'armor', 'cushion'], twist: 'Declares at 12, pays half, lasts 15 points longer' } },
];

export interface Progress {
  xp: number;
  /** Stars earned at each venue, 1 to 3. Missing means not yet won. */
  stars: Record<string, number>;
  /** The day of the last win, for the first-win bonus. */
  winDay: string;
  /** The last game counted, so reopening a result doesn't pay twice. */
  last: string;
  /** Days in a row with a finished game. One missed day is forgiven. */
  streak: number;
  streakDay: number;
  bestStreak: number;
  /** Today's mission counts. */
  missionDay: number;
  missions: Record<string, number>;
  dailyWins: number;
}

const KEY = 'b10-progress';
export const FRESH: Progress = { xp: 0, stars: {}, winDay: '', last: '', streak: 0, streakDay: 0, bestStreak: 0, missionDay: 0, missions: {}, dailyWins: 0 };

export function progress(): Progress {
  try {
    return { ...FRESH, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return FRESH;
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
  mode?: 'daily' | 'gauntlet';
  day: string;
  dayNo: number;
}

export interface Reward {
  lines: [string, number][];
  gained: number;
  before: number;
  after: number;
  stars: number;
}

export interface Mission { id: string; text: string; goal: number; count: (t: Tally, game: Finished) => number }

const MISSIONS: Mission[] = [
  { id: 'win', text: 'Win a game', goal: 1, count: (_t, g) => (g.won ? 1 : 0) },
  { id: 'games', text: 'Finish 2 games', goal: 2, count: () => 1 },
  { id: 'rounds', text: 'Win 3 rounds', goal: 3, count: (t) => t.roundsWon },
  { id: 'declares', text: 'Make 2 good declares', goal: 2, count: (t) => t.goodDeclares },
  { id: 'catch', text: 'Catch a declarer', goal: 1, count: (t) => t.catches },
  { id: 'pairs', text: 'Throw 4 pairs', goal: 4, count: (t) => t.pairs },
  { id: 'triple', text: 'Throw 3 or more cards at once', goal: 1, count: (t) => t.triples },
  { id: 'pile', text: 'Take 4 cards from the pile', goal: 4, count: (t) => t.fromPile },
  { id: 'low', text: 'Win a declare at 4 or less', goal: 1, count: (t) => (t.bestDeclare !== null && t.bestDeclare <= 4 ? 1 : 0) },
  { id: 'daily', text: 'Play the Daily Deal', goal: 1, count: (_t, g) => (g.mode === 'daily' ? 1 : 0) },
];
export const MISSION_XP = 60;

/** Three a day, the same for everyone. */
export const missionsFor = (dayNo: number) => shuffle(MISSIONS, seeded(dayNo, 55)).slice(0, 3);
export const todaysMissions = (p = progress(), dayNo = dayNumber()) =>
  missionsFor(dayNo).map((m) => ({ ...m, done: Math.min(m.goal, p.missionDay === dayNo ? p.missions[m.id] ?? 0 : 0) }));

/** The streak as it stands today: gone if two whole days were missed. */
export const streakNow = (p = progress(), dayNo = dayNumber()) => (dayNo - p.streakDay <= 2 ? p.streak : 0);

export type Unlock = { level: number } | { streak: number } | { gauntlet: true } | { bosses: true } | { dailyWins: number };

export function isUnlocked(u: Unlock, p: Progress, beatGauntlet: boolean) {
  if ('level' in u) return levelFor(p.xp).level >= u.level;
  if ('streak' in u) return p.bestStreak >= u.streak;
  if ('dailyWins' in u) return p.dailyWins >= u.dailyWins;
  if ('bosses' in u) return TOUR.filter((v) => v.boss).every((v) => p.stars[v.id]);
  return beatGauntlet;
}

export function unlockHint(u: Unlock) {
  if ('level' in u) return `Level ${u.level}`;
  if ('streak' in u) return `${u.streak}-day streak`;
  if ('dailyWins' in u) return u.dailyWins === 1 ? 'Win a Daily' : `Win ${u.dailyWins} Dailies`;
  if ('bosses' in u) return 'Beat the bosses';
  return 'Win the Gauntlet';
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

  const streak = game.dayNo === p.streakDay ? p.streak : game.dayNo - p.streakDay <= 2 ? p.streak + 1 : 1;
  if (game.dayNo !== p.streakDay && streak > 1) lines.push([`${streak}-day streak`, Math.min(streak, 7) * 10]);

  const missions = p.missionDay === game.dayNo ? { ...p.missions } : {};
  for (const m of missionsFor(game.dayNo)) {
    const was = missions[m.id] ?? 0;
    missions[m.id] = was + m.count(t, game);
    if (was < m.goal && missions[m.id] >= m.goal) lines.push([`Mission: ${m.text}`, MISSION_XP]);
  }

  const touring = TOUR.some((v) => v.id === game.venue);
  const stars = touring ? starsFor(game.won, t, game.score, Math.min(game.limit, TOUR.find((v) => v.id === game.venue)!.limit)) : 0;
  const had = touring ? p.stars[game.venue!] ?? 0 : 0;
  if (stars && !had) lines.push(['New venue cleared', 100]);
  if (stars > had) lines.push([`New stars × ${stars - had}`, (stars - had) * 30]);

  const gained = lines.reduce((sum, [, n]) => sum + n, 0);
  return {
    progress: {
      xp: p.xp + gained,
      stars: stars > had ? { ...p.stars, [game.venue!]: stars } : p.stars,
      winDay: game.won ? game.day : p.winDay,
      last: game.id,
      streak, streakDay: game.dayNo, bestStreak: Math.max(p.bestStreak, streak),
      missionDay: game.dayNo, missions,
      dailyWins: p.dailyWins + (game.won && game.mode === 'daily' ? 1 : 0),
    },
    reward: { lines, gained, before: p.xp, after: p.xp + gained, stars },
  };
}

export function recordProgress(game: Omit<Finished, 'day' | 'dayNo'>): Reward | null {
  const { progress: next, reward } = award(progress(), { ...game, day: new Date().toDateString(), dayNo: dayNumber() });
  if (reward) localStorage.setItem(KEY, JSON.stringify(next));
  return reward;
}
