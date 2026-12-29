/** What one game at a table passes on to the next: the crown, the forfeit and the knockout. */
import type { Game } from './engine';

export interface Knockout {
  /** Everyone who started the night. */
  entrants: string[];
  /** Knocked out in earlier games, first out first. */
  out: string[];
}

type Finished = Pick<Game, 'players' | 'winners' | 'knockout'>;

/** Who came last: the highest score among those who played and didn't win. A tie names them all. */
export function losers(game: Finished): string[] {
  const out = new Set(game.knockout?.out ?? []);
  const played = game.players.filter((p) => !out.has(p.id) && !game.winners.includes(p.id));
  const worst = Math.max(...played.map((p) => p.score));
  return played.filter((p) => p.score === worst).map((p) => p.id);
}

/** Where a knockout stands once a game has finished. Only one player goes each time. */
export function afterGame(game: Finished) {
  if (!game.knockout) return null;
  const gone = losers(game).at(-1);
  const out = gone ? [...game.knockout.out, gone] : game.knockout.out;
  const left = game.knockout.entrants.filter((id) => !out.includes(id));
  return { gone: gone ?? null, out, left, champion: left.length === 1 ? left[0] : null };
}
