/** Games played with other people, as seen from this device. */
import { weekStart } from './day';

export interface LeagueGame { id: string; at: number; players: string[]; winners: string[] }
export interface Standing { name: string; wins: number; games: number }

const KEY = 'b10-league';
export const leagueGames = () => JSON.parse(localStorage.getItem(KEY) ?? '[]') as LeagueGame[];

export function recordLeague(game: LeagueGame) {
  const games = leagueGames();
  if (games.some((g) => g.id === game.id)) return;
  localStorage.setItem(KEY, JSON.stringify([...games, game].slice(-500)));
}

/** Most wins first; between equals, whoever needed fewer games. */
export function standings(games: LeagueGame[], since = 0): Standing[] {
  const table = new Map<string, Standing>();
  for (const game of games.filter((g) => g.at >= since)) {
    for (const name of game.players) {
      const row = table.get(name) ?? { name, wins: 0, games: 0 };
      row.games++;
      if (game.winners.includes(name)) row.wins++;
      table.set(name, row);
    }
  }
  return [...table.values()].sort((a, b) => b.wins - a.wins || a.games - b.games || a.name.localeCompare(b.name));
}

export const thisWeek = (games = leagueGames(), now = new Date()) => standings(games, weekStart(now));

/** Who topped last week. Shared first place means no champion. */
export function lastChampion(games = leagueGames(), now = new Date()) {
  const start = weekStart(now);
  const before = weekStart(new Date(start - 86400000));
  const [first, second] = standings(games.filter((g) => g.at < start), before);
  return first && first.wins > 0 && first.wins !== second?.wins ? first.name : null;
}
