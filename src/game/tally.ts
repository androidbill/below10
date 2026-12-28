/** What each player got up to over a whole game, for the awards at the end. */
export interface Tally {
  roundsWon: number;
  goodDeclares: number;
  caught: number;
  /** The lowest total they declared with and got away with. */
  bestDeclare: number | null;
  biggestThrow: number;
  fromPile: number;
  rounds: number;
  /** Times they ended a round by catching the declarer out. */
  catches: number;
  /** The most points one catch has cost them. */
  worstCatch: number;
  pairs: number;
  triples: number;
  /** Doubled declares that came off. */
  doubles: number;
}

export const NO_TALLY: Tally = { roundsWon: 0, goodDeclares: 0, caught: 0, bestDeclare: null, biggestThrow: 0, fromPile: 0, rounds: 0, catches: 0, worstCatch: 0, pairs: 0, triples: 0, doubles: 0 };

export function awards(players: { id: string; name: string }[], tally: Record<string, Tally>) {
  const out: { title: string; icon: string; who: string; note: string }[] = [];
  const give = (title: string, icon: string, score: (t: Tally) => number, note: (n: number) => string, least = 1) => {
    const scores = players.map((p) => ({ name: p.name, n: score(tally[p.id] ?? NO_TALLY) }));
    const top = Math.max(...scores.map((s) => s.n));
    if (top >= least) out.push({ title, icon, who: scores.filter((s) => s.n === top).map((s) => s.name).join(' & '), note: note(top) });
  };
  // Lower is better here, so it's scored upside down.
  give('Best declare', '🎯', (t) => (t.bestDeclare === null ? -1 : 100 - t.bestDeclare), (n) => `declared at ${100 - n}`);
  give('Round boss', '👑', (t) => t.roundsWon, (n) => `${n} round${n > 1 ? 's' : ''} won`, 2);
  give('Most caught', '🚨', (t) => t.caught, (n) => `caught ${n} time${n > 1 ? 's' : ''}`);
  give('Big thrower', '💥', (t) => t.biggestThrow, (n) => `${n} cards in one go`, 3);
  give('Pile diver', '🤿', (t) => t.fromPile, (n) => `took ${n} from the pile`, 3);
  return out;
}
