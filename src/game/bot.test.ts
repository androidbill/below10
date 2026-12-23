import { describe, expect, it } from 'vitest';
import { type Level, botView, chooseAction } from './bot';
import { apply, currentPlayer, newGame, nextRound } from './engine';

/** A repeatable random source, so the results don't change from run to run. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Share of two-player matches won by the first level. */
function contest(first: Level, second: Level, matches: number) {
  const random = seeded(7);
  const levels: Record<string, Level> = { a: first, b: second };
  let wins = 0;
  for (let n = 0; n < matches; n++) {
    let g = newGame([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], 'match', random);
    for (let step = 0; step < 3000 && g.status !== 'matchOver'; step++) {
      // An illegal choice would throw here.
      g = g.status === 'roundOver'
        ? nextRound(g, random)
        : apply(g, currentPlayer(g), chooseAction(botView(g), levels[currentPlayer(g)], random), random);
    }
    expect(g.status).toBe('matchOver');
    wins += g.winners.includes('a') ? 1 / g.winners.length : 0;
  }
  return wins / matches;
}

describe('bots', () => {
  it('are stronger at each level', () => {
    const results = {
      mediumOverEasy: contest('medium', 'easy', 200),
      hardOverMedium: contest('hard', 'medium', 200),
      hardOverEasy: contest('hard', 'easy', 200),
    };
    console.log(results);
    expect(results.mediumOverEasy).toBeGreaterThan(0.6);
    expect(results.hardOverMedium).toBeGreaterThan(0.55);
    expect(results.hardOverEasy).toBeGreaterThan(0.7);
  }, 60_000);

  it('are not told what others hold', () => {
    const view = botView(newGame([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], 'match', seeded(1)));
    expect(view.others).toEqual([{ cards: 7, known: [] }]);
  });
});
