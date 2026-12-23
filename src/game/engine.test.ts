import { describe, expect, it } from 'vitest';
import { total } from './cards';
import { type Game, apply, autoPlay, currentPlayer, newGame, nextRound } from './engine';

const seats = [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Ben' }, { id: 'c', name: 'Cy' }];
const fixed = () => 0;
// Card ids: rank = id % 13, suit = id / 13.
const ACE = 0, TWO = 1, THREE = 2, KING = 12;

function rigged(hands: Record<string, number[]>, extra: Partial<Game['round']> = {}): Game {
  const g = newGame(seats, 'match', fixed);
  return { ...g, round: { ...g.round, order: ['a', 'b', 'c'], turn: 0, hands: { ...g.round.hands, ...hands }, ...extra } };
}

function allCards(g: Game) {
  return [...g.round.deck, ...g.round.pile, ...Object.values(g.round.hands).flat()].sort((x, y) => x - y);
}

describe('dealing', () => {
  it('deals seven cards each and turns one up', () => {
    const g = newGame(seats, 'match');
    for (const p of seats) expect(g.round.hands[p.id]).toHaveLength(7);
    expect(g.round.pile).toHaveLength(1);
    expect(g.round.deck).toHaveLength(52 - 21 - 1);
    expect(new Set(allCards(g)).size).toBe(52);
  });
  it('rejects one player or seven', () => {
    expect(() => newGame(seats.slice(0, 1), 'match')).toThrow();
    expect(() => newGame(Array.from({ length: 7 }, (_, i) => ({ id: `${i}`, name: `${i}` })), 'match')).toThrow();
  });
});

describe('turns', () => {
  it('requires drawing before throwing, and only on your turn', () => {
    const g = rigged({});
    expect(() => apply(g, 'a', { type: 'throw', cards: [g.round.hands.a[0]] })).toThrow();
    expect(() => apply(g, 'b', { type: 'draw', from: 'deck' })).toThrow();
  });
  it('throws a set of one rank but not mixed ranks', () => {
    let g = rigged({ a: [KING, KING + 13, TWO] });
    g = apply(g, 'a', { type: 'draw', from: 'deck' });
    expect(() => apply(g, 'a', { type: 'throw', cards: [KING, TWO] })).toThrow();
    g = apply(g, 'a', { type: 'throw', cards: [KING, KING + 13] });
    expect(g.round.pile.slice(-2)).toEqual([KING, KING + 13]);
    expect(currentPlayer(g)).toBe('b');
  });
  it('will not take a card from the pile and throw it straight back', () => {
    let g = rigged({ a: [TWO, THREE] }, { pile: [KING] });
    g = apply(g, 'a', { type: 'draw', from: 'pile' });
    expect(() => apply(g, 'a', { type: 'throw', cards: [KING] })).toThrow();
  });
  it('rebuilds an empty deck from the discard pile', () => {
    const g = rigged({}, { deck: [], pile: [3, 4, 5] });
    const after = apply(g, 'a', { type: 'draw', from: 'deck' });
    expect(after.round.pile).toEqual([5]);
    expect(after.round.deck).toHaveLength(1);
    expect([...after.round.deck, after.round.hands.a.at(-1)!].sort()).toEqual([3, 4]);
  });
});

describe('declaring', () => {
  it('is refused above 9', () => {
    expect(() => apply(rigged({ a: [KING] }), 'a', { type: 'declare' })).toThrow();
  });
  it('wins when strictly lowest', () => {
    const g = apply(rigged({ a: [ACE], b: [KING], c: [THREE] }), 'a', { type: 'declare' });
    expect(g.result?.winners).toEqual(['a']);
    expect(g.players.map((p) => p.score)).toEqual([1, 10, 3]);
  });
  it('loses a tie and takes the penalty', () => {
    const g = apply(rigged({ a: [THREE], b: [THREE + 13], c: [KING] }), 'a', { type: 'declare' });
    expect(g.result?.declarerBeaten).toBe(true);
    expect(g.result?.winners).toEqual(['b']);
    expect(g.players[0].score).toBe(23);
  });
  it('happens by itself for an empty hand', () => {
    let g = rigged({ a: [KING], b: [] });
    g = apply(g, 'a', { type: 'draw', from: 'deck' });
    g = apply(g, 'a', { type: 'throw', cards: [KING] });
    expect(g.result?.declarer).toBe('b');
  });
});

describe('match', () => {
  it('eliminates over 50 but not at 50', () => {
    const g = rigged({ a: [ACE], b: [KING], c: [KING + 13] });
    const scored = { ...g, players: g.players.map((p) => ({ ...p, score: p.id === 'b' ? 40 : p.id === 'c' ? 41 : 0 })) };
    const after = apply(scored, 'a', { type: 'declare' });
    expect(after.players.map((p) => p.eliminated)).toEqual([false, false, true]);
    expect(nextRound(after).round.order).not.toContain('c');
  });
  it('uses the match total that was chosen', () => {
    const g = newGame(seats, 'match', fixed, 0, undefined, 100);
    const scored = { ...g, players: g.players.map((p) => ({ ...p, score: p.id === 'b' ? 90 : p.id === 'c' ? 91 : 0 })),
      round: { ...g.round, order: ['a', 'b', 'c'], turn: 0, hands: { a: [ACE], b: [KING], c: [KING + 13] } } };
    const after = apply(scored, 'a', { type: 'declare' });
    expect(after.players.map((p) => p.eliminated)).toEqual([false, false, true]);
    expect(nextRound(after).limit).toBe(100);
  });
  it('plays whole matches to a winner without losing cards', () => {
    for (let n = 0; n < 200; n++) {
      let g = newGame(seats, 'match');
      for (let step = 0; step < 5000 && g.status !== 'matchOver'; step++) {
        if (g.status === 'roundOver') g = nextRound(g);
        else if (g.round.phase === 'draw' && total(g.round.hands[currentPlayer(g)]) <= 9) {
          g = apply(g, currentPlayer(g), { type: 'declare' });
        } else g = autoPlay(g);
        expect(allCards(g)).toHaveLength(52);
      }
      expect(g.status).toBe('matchOver');
      expect(g.winners.length).toBeGreaterThan(0);
    }
  });
});
