import { describe, expect, it } from 'vitest';
import { type Level, botView, chooseAction } from './bot';
import { JOKERS, total } from './cards';
import { type Game, apply, currentPlayer, newGame, nextRound } from './engine';
import { CLASSIC, type Rules, fullDeck, isRun, isThrow, joins, maxPlayers } from './rules';

// Card ids are suit * 13 + rank - 1; the second deck adds 52.
const card = (rank: number, suit = 0) => suit * 13 + rank - 1;
const [J1, J2, J3, J4] = JOKERS;
const runsOn: Rules = { ...CLASSIC, runs: true };

describe('jokers', () => {
  it('count -1, +4, -6 or +8 by how many are held', () => {
    const base = [card(10), card(10, 1)];
    expect([[J1], [J1, J2], [J1, J2, J3], JOKERS].map((j) => total([...base, ...j]))).toEqual([19, 24, 14, 28]);
  });
  it('never take a hand below zero', () => {
    expect(total([card(2), J1])).toBe(1);
    expect(total([card(1), J1])).toBe(0);
    expect(total([J1, J2, J3])).toBe(0);
  });
  it('go together but are not wild', () => {
    expect(isThrow([J1, J2])).toBe(true);
    expect(isThrow([J1, card(5)], runsOn)).toBe(false);
    expect(isRun([card(3), card(4), J1])).toBe(false);
  });
});

describe('runs', () => {
  it('need three in a row in one suit, with the Ace low', () => {
    expect(isRun([card(5), card(3), card(4)])).toBe(true);
    expect(isRun([card(1), card(2), card(3)])).toBe(true);
    expect(isRun([card(12), card(13), card(1)])).toBe(false);
    expect(isRun([card(3), card(4)])).toBe(false);
    expect(isRun([card(3), card(4), card(5, 1)])).toBe(false);
  });
  it('are only allowed when switched on', () => {
    const run = [card(3), card(4), card(5)];
    expect(isThrow(run)).toBe(false);
    expect(isThrow(run, runsOn)).toBe(true);
  });
  it('build up one tap at a time', () => {
    const hand = [card(3), card(4), card(5), card(9), card(3, 1)];
    expect(joins([card(3)], card(5), hand, runsOn)).toBe(true);
    expect(joins([card(3)], card(9), hand, runsOn)).toBe(false);
    expect(joins([card(3)], card(4), [card(3), card(4)], runsOn)).toBe(false);
    expect(joins([card(3)], card(3, 1), hand, runsOn)).toBe(true);
  });
  it('leave the highest card on top of the pile', () => {
    let g = newGame([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], 'match', () => 0, 0, runsOn);
    g = { ...g, round: { ...g.round, order: ['a', 'b'], turn: 0, hands: { a: [card(5), card(3), card(4), card(9)], b: [card(13)] }, deck: [card(2, 2)] } };
    g = apply(g, 'a', { type: 'draw', from: 'deck' });
    g = apply(g, 'a', { type: 'throw', cards: [card(5), card(3), card(4)] });
    expect(g.round.pile.slice(-3)).toEqual([card(3), card(4), card(5)]);
  });
});

describe('two decks', () => {
  const eight = Array.from({ length: 8 }, (_, i) => ({ id: `${i}`, name: `${i}` }));
  it('seat eight and allow five of a kind', () => {
    const rules: Rules = { ...CLASSIC, decks: 2 };
    expect(maxPlayers(rules)).toBe(8);
    expect(fullDeck(rules)).toHaveLength(104);
    expect(newGame(eight, 'match', Math.random, 0, rules).round.order).toHaveLength(8);
    expect(() => newGame(eight, 'match')).toThrow();
    expect(isThrow([card(7), card(7, 1), card(7, 2), card(7, 3), card(7) + 52])).toBe(true);
  });
});

describe('scoring settings', () => {
  const declare = (rules: Rules, a: number[], b: number[]) => {
    let g = newGame([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], 'match', () => 0, 0, rules);
    g = { ...g, round: { ...g.round, order: ['a', 'b'], turn: 0, hands: { a, b } } };
    return apply(g, 'a', { type: 'declare' }).result!.added;
  };
  it('can let a winning declarer score nothing', () => {
    expect(declare(CLASSIC, [card(3)], [card(9)])).toEqual({ a: 3, b: 9 });
    expect(declare({ ...CLASSIC, freeWin: true }, [card(3)], [card(9)])).toEqual({ a: 0, b: 9 });
    // Caught out, so the penalty still applies.
    expect(declare({ ...CLASSIC, freeWin: true }, [card(9)], [card(3)])).toEqual({ a: 19, b: 3 });
  });
  it('can punish everyone else for a winning declare at 0', () => {
    const on = { ...CLASSIC, zeroBonus: true };
    expect(declare(on, [], [card(9)])).toEqual({ a: 0, b: 19 });
    expect(declare(on, [card(1)], [card(9)])).toEqual({ a: 1, b: 9 });
    expect(declare(on, [], [])).toEqual({ a: 10, b: 0 });
  });
});

describe('last chance', () => {
  const seats = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }];
  const start = (rules: Rules, hands: Record<string, number[]>) => {
    const g = newGame(seats, 'match', () => 0, 0, rules);
    return { ...g, round: { ...g.round, order: ['a', 'b', 'c'], turn: 0, hands, deck: [card(13, 3), card(12, 3), card(11, 3)] } };
  };
  const turn = (g: Game, id: string) => {
    g = apply(g, id, { type: 'draw', from: 'deck' });
    return apply(g, id, { type: 'throw', cards: [g.round.hands[id].at(-2)!] });
  };
  it('gives everyone else one more turn, then scores', () => {
    let g = apply(start({ ...CLASSIC, lastTurn: true }, { a: [card(5)], b: [card(9), card(2)], c: [card(8), card(3)] }), 'a', { type: 'declare' });
    expect(g.status).toBe('playing');
    expect(currentPlayer(g)).toBe('b');
    expect(() => apply(g, 'b', { type: 'declare' })).toThrow();
    g = turn(g, 'b');
    expect(g.status).toBe('playing');
    g = turn(g, 'c');
    expect(g.status).toBe('roundOver');
    expect(g.result!.declarer).toBe('a');
  });
  it('gives no last turn to someone with no cards left', () => {
    let g = apply(start({ ...CLASSIC, lastTurn: true }, { a: [card(5)], b: [], c: [card(8), card(3)] }), 'a', { type: 'declare' });
    expect(currentPlayer(g)).toBe('c');
    g = turn(g, 'c');
    expect(g.status).toBe('roundOver');
    const alone = apply(start({ ...CLASSIC, lastTurn: true }, { a: [card(5)], b: [], c: [] }), 'a', { type: 'declare' });
    expect(alone.status).toBe('roundOver');
  });
  it('ends at once when it is off', () => {
    const g = apply(start(CLASSIC, { a: [card(5)], b: [card(9)], c: [card(8)] }), 'a', { type: 'declare' });
    expect(g.status).toBe('roundOver');
  });
});

describe('every combination', () => {
  it('plays to a winner with bots, keeping every card', () => {
    const levels: Level[] = ['easy', 'medium', 'hard'];
    for (const decks of [1, 2] as const) for (const runs of [false, true]) for (const jokers of [false, true]) {
      const rules: Rules = { ...CLASSIC, decks, runs, jokers, freeWin: runs, zeroBonus: jokers, lastTurn: decks === 2 || runs };
      const all = fullDeck(rules).join();
      for (const count of [2, maxPlayers(rules)]) {
        const seats = Array.from({ length: count }, (_, i) => ({ id: `${i}`, name: `${i}` }));
        let g: Game = newGame(seats, 'match', Math.random, 0, rules);
        for (let step = 0; step < 6000 && g.status !== 'matchOver'; step++) {
          g = g.status === 'roundOver' ? nextRound(g) : apply(g, currentPlayer(g), chooseAction(botView(g), levels[+currentPlayer(g) % 3]));
          const held = [...g.round.deck, ...g.round.pile, ...Object.values(g.round.hands).flat()];
          expect(held.sort((a, b) => a - b).join()).toBe(all);
        }
        expect(g.status).toBe('matchOver');
      }
    }
  }, 240_000);
});

describe('tally and series', () => {
  it('records declares and counts the game won', () => {
    let g = newGame([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], 'single', () => 0);
    g = { ...g, round: { ...g.round, order: ['a', 'b'], turn: 0, hands: { a: [card(3)], b: [card(9)] } } };
    const done = apply(g, 'a', { type: 'declare' });
    expect(done.tally!.a).toMatchObject({ goodDeclares: 1, bestDeclare: 3, roundsWon: 1, caught: 0 });
    expect(done.wins).toEqual({ a: 1 });
  });
});
