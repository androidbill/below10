/** What this phone remembers about an evening's play, and about each rival. */

export interface NightPlayer {
  /** The most points taken in one round. */
  worstHand: number;
  rounds: number;
  catches: number;
  caught: number;
  /** The lowest declare that got through. */
  bestDeclare: number | null;
  hits: number;
}
export interface Night { code: string; at: number; seen: string[]; players: Record<string, NightPlayer> }
export interface Rival { name: string; caught: number; caughtBy: number }

const NIGHT = 'b10-night';
const RIVALS = 'b10-rivals';
/** Longer than this without a round, and it's a new night. */
const GAP = 8 * 3600_000;
const NONE: NightPlayer = { worstHand: 0, rounds: 0, catches: 0, caught: 0, bestDeclare: null, hits: 0 };

export function night(code: string, now = Date.now()): Night {
  const saved = JSON.parse(localStorage.getItem(NIGHT) ?? 'null') as Night | null;
  return saved && saved.code === code && now - saved.at < GAP ? saved : { code, at: now, seen: [], players: {} };
}

/** Files something once, however many times the screen showing it is drawn. */
function file(code: string, id: string, change: (player: (name: string) => NightPlayer) => void) {
  const n = night(code);
  if (n.seen.includes(id)) return false;
  change((name) => (n.players[name] ??= { ...NONE }));
  localStorage.setItem(NIGHT, JSON.stringify({ ...n, at: Date.now(), seen: [...n.seen, id].slice(-400) }));
  return true;
}

export const recordHit = (code: string, id: string, name: string) => file(code, id, (player) => { player(name).hits++; });

export interface PlayedRound {
  me: string;
  /** Names without their portraits. */
  names: Record<string, string>;
  declarer: string | null;
  declarerBeaten: boolean;
  declared: number;
  winners: string[];
  added: Record<string, number>;
}

export const rivals = () => JSON.parse(localStorage.getItem(RIVALS) ?? '{}') as Record<string, Rival>;

export function recordRound(code: string, id: string, r: PlayedRound) {
  const fresh = file(code, id, (player) => {
    for (const [p, points] of Object.entries(r.added)) player(r.names[p]).worstHand = Math.max(player(r.names[p]).worstHand, points);
    for (const w of r.winners) player(r.names[w]).rounds++;
    if (r.declarer === null) return;
    const declarer = player(r.names[r.declarer]);
    if (r.declarerBeaten) {
      declarer.caught++;
      for (const w of r.winners) player(r.names[w]).catches++;
    } else declarer.bestDeclare = Math.min(declarer.bestDeclare ?? 99, r.declared);
  });
  if (!fresh || !r.declarerBeaten || r.declarer === null) return;
  const all = rivals();
  const rival = (p: string) => {
    const one = (all[p] ??= { name: r.names[p], caught: 0, caughtBy: 0 });
    one.name = r.names[p];
    return one;
  };
  if (r.declarer === r.me) for (const w of r.winners) rival(w).caughtBy++;
  else if (r.winners.includes(r.me)) rival(r.declarer).caught++;
  localStorage.setItem(RIVALS, JSON.stringify(all));
}

export interface Award { icon: string; title: string; who: string; note: string }

export function recap(n: Night): Award[] {
  const rows = Object.entries(n.players);
  const award = (icon: string, title: string, of: (p: NightPlayer) => number | null, note: (v: number) => string, lowest = false): Award[] => {
    const scored = rows.map(([name, p]) => [name, of(p)] as const).filter((x): x is readonly [string, number] => x[1] !== null && (lowest || x[1] > 0));
    if (!scored.length) return [];
    const best = (lowest ? Math.min : Math.max)(...scored.map((x) => x[1]));
    return [{ icon, title, who: scored.filter((x) => x[1] === best).map((x) => x[0]).join(' and '), note: note(best) }];
  };
  const times = (v: number) => (v === 1 ? 'once' : `${v} times`);
  return [
    ...award('👑', 'Ran the table', (p) => p.rounds, (v) => `won ${v} round${v === 1 ? '' : 's'}`),
    ...award('💀', 'Unluckiest hand', (p) => p.worstHand, (v) => `${v} points in one go`),
    ...award('🪤', 'Trap master', (p) => p.catches, (v) => `caught a declarer ${times(v)}`),
    ...award('🤡', 'Most caught', (p) => p.caught, (v) => `caught ${times(v)}`),
    ...award('🧊', 'Coolest declare', (p) => p.bestDeclare, (v) => `got through at ${v}`, true),
    ...award('🍅', 'Target practice', (p) => p.hits, (v) => `hit ${times(v)}`),
  ];
}
