/** A record of this phone's games, and the achievements earned along the way. */
import { NO_TALLY, type Tally } from '../game/tally';
import { plainName } from './players';

export interface Bucket {
  games: number; wins: number; streak: number; best: number;
  rounds: number; roundsWon: number; declares: number; caught: number; catches: number;
  lowest: number | null; worstCatch: number; biggestThrow: number;
}
export interface Stats {
  bots: Bucket;
  online: Bucket;
  /** Games won by you and by them, against each person played online. */
  rivals: Record<string, { you: number; them: number }>;
  /** Achievement id to the day it was earned. */
  earned: Record<string, string>;
  last: string;
}

const KEY = 'b10-stats';
const EMPTY: Bucket = { games: 0, wins: 0, streak: 0, best: 0, rounds: 0, roundsWon: 0, declares: 0, caught: 0, catches: 0, lowest: null, worstCatch: 0, biggestThrow: 0 };

export function stats(): Stats {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  // The first version kept one set of totals; those games were mostly against bots.
  const bots = saved.bots ?? (saved.games ? { games: saved.games, wins: saved.wins, streak: saved.streak, best: saved.best, declares: saved.declares, caught: saved.caught } : {});
  return { bots: { ...EMPTY, ...bots }, online: { ...EMPTY, ...saved.online }, rivals: mergeRivals(saved.rivals ?? {}), earned: saved.earned ?? {}, last: saved.last ?? '' };
}

/** Older records kept the emoji in front of a name; fold those into the plain name. */
function mergeRivals(saved: Stats['rivals']): Stats['rivals'] {
  const out: Stats['rivals'] = {};
  for (const [name, r] of Object.entries(saved)) {
    const key = plainName(name);
    out[key] = { you: (out[key]?.you ?? 0) + r.you, them: (out[key]?.them ?? 0) + r.them };
  }
  return out;
}

export interface FinishedGame {
  won: boolean;
  tally: Tally | undefined;
  /** Set for a game against bots. */
  level?: 'easy' | 'medium' | 'hard';
  /** The other people, and whether each of them won. */
  others: { name: string; won: boolean }[];
}

export const ACHIEVEMENTS: { id: string; icon: string; title: string; note: string; has: (all: Bucket, s: Stats, game: FinishedGame, t: Tally) => boolean }[] = [
  { id: 'first', icon: '🥇', title: 'First win', note: 'Win a game', has: (a) => a.wins >= 1 },
  { id: 'roll', icon: '🔥', title: 'On a roll', note: 'Win 3 games in a row', has: (_a, s) => Math.max(s.bots.best, s.online.best) >= 3 },
  { id: 'unstoppable', icon: '🚀', title: 'Unstoppable', note: 'Win 5 games in a row', has: (_a, s) => Math.max(s.bots.best, s.online.best) >= 5 },
  { id: 'zero', icon: '0️⃣', title: 'Zero hero', note: 'Declare at 0 and get away with it', has: (a) => a.lowest === 0 },
  { id: 'sharp', icon: '🎯', title: 'Sharpshooter', note: '10 good declares', has: (a) => a.declares >= 10 },
  { id: 'gotcha', icon: '🪤', title: 'Gotcha!', note: 'Catch a declarer', has: (a) => a.catches >= 1 },
  { id: 'trapper', icon: '🕵️', title: 'Trap master', note: 'Catch 10 declarers', has: (a) => a.catches >= 10 },
  { id: 'four', icon: '💥', title: 'Big spender', note: 'Throw 4 cards at once', has: (a) => a.biggestThrow >= 4 },
  { id: 'clean', icon: '✨', title: 'Spotless', note: 'Win a game of 3 rounds or more without being caught', has: (_a, _s, g, t) => g.won && t.caught === 0 && t.rounds >= 3 },
  { id: 'hard', icon: '🧠', title: 'Mastermind', note: 'Beat the Hard bots', has: (_a, _s, g) => g.won && g.level === 'hard' },
  { id: 'social', icon: '🤝', title: 'Good company', note: 'Play 5 games with other people', has: (_a, s) => s.online.games >= 5 },
  { id: 'regular', icon: '🏆', title: 'Regular', note: 'Play 25 games', has: (a) => a.games >= 25 },
];

const add = (b: Bucket, game: FinishedGame, t: Tally): Bucket => {
  const streak = game.won ? b.streak + 1 : 0;
  return {
    games: b.games + 1, wins: b.wins + (game.won ? 1 : 0), streak, best: Math.max(b.best, streak),
    rounds: b.rounds + t.rounds, roundsWon: b.roundsWon + t.roundsWon,
    declares: b.declares + t.goodDeclares, caught: b.caught + t.caught, catches: b.catches + t.catches,
    lowest: t.bestDeclare === null ? b.lowest : Math.min(b.lowest ?? t.bestDeclare, t.bestDeclare),
    worstCatch: Math.max(b.worstCatch, t.worstCatch), biggestThrow: Math.max(b.biggestThrow, t.biggestThrow),
  };
};

/** Both kinds of game added together, for achievements. */
export const combined = (s: Stats): Bucket => {
  const [a, b] = [s.bots, s.online];
  const lows = [a.lowest, b.lowest].filter((n) => n !== null);
  return {
    games: a.games + b.games, wins: a.wins + b.wins, streak: Math.max(a.streak, b.streak), best: Math.max(a.best, b.best),
    rounds: a.rounds + b.rounds, roundsWon: a.roundsWon + b.roundsWon, declares: a.declares + b.declares, caught: a.caught + b.caught, catches: a.catches + b.catches,
    lowest: lows.length ? Math.min(...lows) : null, worstCatch: Math.max(a.worstCatch, b.worstCatch), biggestThrow: Math.max(a.biggestThrow, b.biggestThrow),
  };
};

/** Counts a finished game once, and returns the ids of any achievements it unlocked. */
export function recordGame(id: string, game: FinishedGame): string[] {
  const s = stats();
  if (s.last === id) return [];
  const t = { ...NO_TALLY, ...game.tally };
  if (game.level) s.bots = add(s.bots, game, t);
  else {
    s.online = add(s.online, game, t);
    for (const other of game.others) {
      const r = s.rivals[other.name] ?? { you: 0, them: 0 };
      s.rivals[other.name] = { you: r.you + (game.won && !other.won ? 1 : 0), them: r.them + (other.won && !game.won ? 1 : 0) };
    }
  }
  s.last = id;
  const fresh = ACHIEVEMENTS.filter((a) => !s.earned[a.id] && a.has(combined(s), s, game, t)).map((a) => a.id);
  for (const a of fresh) s.earned[a] = new Date().toLocaleDateString();
  localStorage.setItem(KEY, JSON.stringify(s));
  return fresh;
}
