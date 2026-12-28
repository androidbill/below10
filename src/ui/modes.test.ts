import { describe, expect, it } from 'vitest';
import { maxPlayers } from '../game/rules';
import { dailySetup } from './daily';
import { STAGES, afterFight, choosePerk, newRun, stageSetup } from './gauntlet';
import { standings } from './league';

describe('daily deal', () => {
  it('is the same all day and changes the next', () => {
    expect(dailySetup(5)).toEqual(dailySetup(5));
    expect(dailySetup(6).seed).not.toBe(dailySetup(5).seed);
  });
});

describe('gauntlet', () => {
  it('offers three new perks after a win and ends on a loss', () => {
    const won = afterFight(newRun(), true);
    expect(won.stage).toBe(1);
    expect(new Set(won.offer).size).toBe(3);
    const picked = choosePerk(won, won.offer![0]);
    expect(picked.perks).toEqual([won.offer![0]]);
    expect(afterFight(picked, false).over).toBe('lost');
    expect(afterFight({ ...newRun(), stage: STAGES.length - 1 }, true).over).toBe('won');
    for (let i = 0; i < STAGES.length; i++) {
      const setup = stageSetup({ ...newRun(), stage: i });
      expect((setup.bots as string[]).length + 1).toBeLessThanOrEqual(maxPlayers(setup.rules));
    }
  });
});

describe('league', () => {
  it('ranks by wins, then fewer games', () => {
    const game = (id: string, winners: string[], players: string[]) => ({ id, at: 1, winners, players });
    const table = standings([game('1', ['Ann'], ['Ann', 'Bo']), game('2', ['Cy'], ['Cy', 'Bo']), game('3', ['Ann'], ['Ann', 'Bo'])]);
    expect(table.map((r) => r.name)).toEqual(['Ann', 'Cy', 'Bo']);
    expect(standings([game('1', ['Ann'], ['Ann'])], 2)).toEqual([]);
  });
});
