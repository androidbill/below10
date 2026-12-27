import { describe, expect, it } from 'vitest';
import { maxPlayers } from '../game/rules';
import { NO_TALLY } from '../game/tally';
import { AVATARS, fullName, parseName } from './players';
import { type Progress, TOUR, award, levelFor, starsFor, stepFor, venueOpen } from './progress';

const fresh: Progress = { xp: 0, stars: {}, winDay: '', last: '' };
const game = { id: 'a', won: true, tally: { ...NO_TALLY, roundsWon: 2 }, score: 10, limit: 30, venue: 'kitchen', day: 'today' };

describe('names', () => {
  it('reads the portrait from new and old names', () => {
    expect(parseName(fullName('owl', 'Ann Lee'))).toEqual({ avatar: 'owl', name: 'Ann Lee' });
    expect(parseName('🐼 Max')).toEqual({ avatar: 'panda', name: 'Max' });
    expect(AVATARS).toContain(parseName('Plain Name').avatar);
    expect(parseName('Plain Name').name).toBe('Plain Name');
  });
});

describe('progress', () => {
  it('climbs levels as XP adds up', () => {
    expect(levelFor(0).level).toBe(1);
    expect(levelFor(stepFor(1))).toEqual({ level: 2, into: 0, step: stepFor(2) });
  });

  it('pays once for a game, with the venue and first-win bonuses', () => {
    const first = award(fresh, game);
    expect(first.reward!.stars).toBe(3);
    expect(first.reward!.gained).toBe(20 + 20 + 60 + 50 + 100 + 90);
    expect(award(first.progress, game).reward).toBeNull();
    const again = award(first.progress, { ...game, id: 'b' });
    expect(again.reward!.gained).toBe(20 + 20 + 60);
  });

  it('gives no stars for a loss and keeps the best result', () => {
    expect(starsFor(false, NO_TALLY, 0, 30)).toBe(0);
    expect(starsFor(true, { ...NO_TALLY, caught: 1 }, 29, 30)).toBe(1);
    const best = award(fresh, game).progress;
    expect(award(best, { ...game, id: 'c', score: 29 }).progress.stars.kitchen).toBe(3);
  });

  it('opens venues one at a time, each with a seatable table', () => {
    expect(venueOpen(1, {})).toBe(false);
    expect(venueOpen(1, { kitchen: 1 })).toBe(true);
    for (const v of TOUR) expect(v.opponents.length + 1).toBeLessThanOrEqual(maxPlayers(v.rules));
  });
});
