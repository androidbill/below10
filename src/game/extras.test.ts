import { describe, expect, it } from 'vitest';
import { total } from './cards';
import { highlight } from './highlights';
import { afterGame } from './night';
import { type Game, apply, currentPlayer, newGame, nextRound, autoPlay, PENALTY } from './engine';
import { CLASSIC } from './rules';

const seats = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Ben' }];
const fixed = () => 0;
const all = (g: Game) => [...g.round.deck, ...g.round.pile, ...Object.values(g.round.hands).flat()].sort((x, y) => x - y);

function rigged(a: number[], b: number[], change: Partial<Game> = {}): Game {
  const g = { ...newGame(seats, 'match', fixed, 0, { ...CLASSIC, doubles: true }), ...change };
  return { ...g, round: { ...g.round, order: ['a', 'b'], turn: 0, hands: { a, b } } };
}

describe('shared deals', () => {
  const play = () => {
    let g = newGame(seats, 'match', Math.random, 0, CLASSIC, 999, { seed: 42, rounds: 3 });
    const deals = [g.round.hands];
    while (g.status !== 'matchOver') {
      if (g.status === 'roundOver') { g = nextRound(g); deals.push(g.round.hands); }
      else g = autoPlay(g);
    }
    return { deals, scores: g.players.map((p) => p.score), g };
  };
  it('plays out the same for the same number and stops after the set rounds', () => {
    const one = play();
    expect(play().deals).toEqual(one.deals);
    expect(one.g.roundNo).toBe(3);
    expect(one.g.winners.length).toBeGreaterThan(0);
    expect(one.g.players.every((p) => !p.eliminated)).toBe(true);
  });
});

describe('doubling', () => {
  it('pays a bonus when it comes off and doubles the penalty when it does not', () => {
    const win = apply(rigged([0, 1], [12, 25]), 'a', { type: 'declare', double: true });
    expect(win.result!.added).toEqual({ a: 3, b: 30 });
    const caught = apply(rigged([1, 2], [0]), 'a', { type: 'declare', double: true });
    expect(caught.result!.added.a).toBe(total([1, 2]) + 2 * PENALTY);
  });
  it('is refused where the rule is off', () => {
    const g = rigged([0], [12], { rules: CLASSIC });
    expect(() => apply(g, 'a', { type: 'declare', double: true })).toThrow();
  });
});

describe('perks', () => {
  it('reaches to 12, halves a penalty and gives a head start', () => {
    const high = [9, 0];
    expect(() => apply(rigged(high, [12]), 'a', { type: 'declare' })).toThrow();
    expect(apply(rigged(high, [12, 25], { perks: { a: ['reach'] } }), 'a', { type: 'declare' }).result!.declarerBeaten).toBe(false);
    expect(apply(rigged([1], [0], { perks: { a: ['armor'] } }), 'a', { type: 'declare' }).result!.added.a).toBe(2 + PENALTY / 2);
    const g = newGame(seats, 'match', fixed, 0, CLASSIC, 30, { perks: { a: ['headstart'] } });
    expect(g.players.map((p) => p.score)).toEqual([0, 10]);
  });
  it('trades cards without losing any, once a round', () => {
    const start = newGame(seats, 'match', Math.random, 0, CLASSIC, 30, { perks: { a: ['swap', 'redeal', 'peek'], b: ['swap', 'redeal', 'peek'] } });
    const me = currentPlayer(start);
    const swapped = apply(start, me, { type: 'power', power: 'swap', card: start.round.hands[me][0] });
    expect(all(swapped)).toEqual(all(start));
    expect(swapped.round.hands[me]).toHaveLength(7);
    expect(() => apply(swapped, me, { type: 'power', power: 'swap', card: swapped.round.hands[me][0] })).toThrow();
    const dealt = apply(swapped, me, { type: 'power', power: 'redeal' });
    expect(all(dealt)).toEqual(all(start));
    expect(dealt.round.hands[me]).toHaveLength(7);
    expect(apply(dealt, me, { type: 'power', power: 'peek' }).round.peek!.by).toBe(me);
  });
  it('are refused to those without them', () => {
    expect(() => apply(rigged([1], [0]), 'a', { type: 'power', power: 'peek' })).toThrow();
  });
});

describe('highlights', () => {
  const name = (id: string) => id;
  it('spots the close ones', () => {
    const round = (mine: number[], other: number[]) => apply(rigged(mine, other), 'a', { type: 'declare' }).result!;
    expect(highlight(round([2], [2 + 13]), name)!.title).toBe('Caught on a tie');
    expect(highlight(round([2], [1]), name)!.title).toBe('Caught by 1');
    expect(highlight(round([1], [2]), name)!.title).toBe('Won by a whisker');
    expect(highlight(round([1], [12]), name)).toBeNull();
  });
});

describe('a knockout night', () => {
  const four = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Ben' }, { id: 'c', name: 'Cy' }, { id: 'd', name: 'Dee' }];
  const entrants = four.map((p) => p.id);

  it('keeps the knocked out in their seats, dealt no cards', () => {
    for (let n = 0; n < 30; n++) {
      const g = newGame(four, 'match', Math.random, 0, CLASSIC, 50, { knockout: { entrants, out: ['b'] } });
      expect(g.round.order).not.toContain('b');
      expect(g.round.hands.b).toBeUndefined();
      expect(g.players.find((p) => p.id === 'b')!.eliminated).toBe(true);
    }
  });

  it('knocks out one player a game until there is a champion', () => {
    const finished = (out: string[], scores: number[], winners: string[]) => ({
      players: four.map((p, i) => ({ ...p, score: scores[i], eliminated: false })), winners, knockout: { entrants, out },
    });
    expect(afterGame(finished([], [10, 60, 55, 20], ['a']))).toMatchObject({ gone: 'b', champion: null });
    expect(afterGame(finished(['b'], [10, 0, 55, 55], ['a']))).toMatchObject({ gone: 'd', left: ['a', 'c'] });
    expect(afterGame(finished(['b', 'd'], [10, 0, 55, 0], ['a']))).toMatchObject({ gone: 'c', champion: 'a' });
  });
});
