import { describe, expect, it } from 'vitest';
import { maxPlayers } from '../game/rules';
import { NO_TALLY } from '../game/tally';
import { AVATARS, fullName, parseName } from './players';
import { FRESH as fresh, MISSION_XP, type Reward, TOUR, award, levelFor, missionsFor, starsFor, stepFor, streakNow, venueOpen } from './progress';

const game = { id: 'a', won: true, tally: { ...NO_TALLY, roundsWon: 2 }, score: 10, limit: 30, venue: 'kitchen', day: 'today', dayNo: 1 };
/** XP apart from missions, which change from day to day. */
const base = (r: Reward) => r.gained - MISSION_XP * r.lines.filter(([l]) => l.startsWith('Mission')).length;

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
    expect(base(first.reward!)).toBe(20 + 20 + 60 + 50 + 100 + 90);
    expect(award(first.progress, game).reward).toBeNull();
    const again = award(first.progress, { ...game, id: 'b' });
    expect(base(again.reward!)).toBe(20 + 20 + 60);
  });

  it('gives no stars for a loss and keeps the best result', () => {
    expect(starsFor(false, NO_TALLY, 0, 30)).toBe(0);
    expect(starsFor(true, { ...NO_TALLY, caught: 1 }, 29, 30)).toBe(1);
    const best = award(fresh, game).progress;
    expect(award(best, { ...game, id: 'c', score: 29 }).progress.stars.kitchen).toBe(3);
  });

  it('keeps a streak through one missed day, not two', () => {
    let p = award(fresh, game).progress;
    p = award(p, { ...game, id: 'd', dayNo: 3 }).progress;
    expect(p.streak).toBe(2);
    expect(streakNow(p, 5)).toBe(2);
    expect(streakNow(p, 6)).toBe(0);
    expect(award(p, { ...game, id: 'e', dayNo: 6 }).progress.streak).toBe(1);
  });

  it('pays each mission once, and picks three a day', () => {
    expect(new Set(missionsFor(4).map((m) => m.id)).size).toBe(3);
    const rich = { ...game, tally: { ...NO_TALLY, roundsWon: 9, goodDeclares: 9, catches: 9, pairs: 9, triples: 9, fromPile: 9, bestDeclare: 0 }, mode: 'daily' as const };
    const first = award(fresh, rich);
    const paid = first.reward!.lines.filter(([l]) => l.startsWith('Mission')).length;
    expect(paid).toBeGreaterThan(0);
    const second = award(first.progress, { ...rich, id: 'z' }).reward!.lines.filter(([l]) => l.startsWith('Mission')).length;
    expect(paid + second).toBeLessThanOrEqual(3);
  });

  it('opens venues one at a time, each with a seatable table', () => {
    expect(venueOpen(1, {})).toBe(false);
    expect(venueOpen(1, { kitchen: 1 })).toBe(true);
    for (const v of TOUR) expect(v.opponents.length + 1).toBeLessThanOrEqual(maxPlayers(v.rules));
  });
});
