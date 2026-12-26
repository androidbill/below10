/** A record of this phone's games. */
export interface Stats { games: number; wins: number; streak: number; best: number; declares: number; caught: number; last: string }

const KEY = 'b10-stats';
const NONE: Stats = { games: 0, wins: 0, streak: 0, best: 0, declares: 0, caught: 0, last: '' };

export const stats = (): Stats => ({ ...NONE, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') });

/** Counts a finished game once, however many times the screen showing it is opened. */
export function recordGame(id: string, won: boolean, declares: number, caught: number) {
  const s = stats();
  if (s.last === id) return;
  const streak = won ? s.streak + 1 : 0;
  localStorage.setItem(KEY, JSON.stringify({
    games: s.games + 1, wins: s.wins + (won ? 1 : 0), streak, best: Math.max(s.best, streak),
    declares: s.declares + declares, caught: s.caught + caught, last: id,
  } satisfies Stats));
}
