/** Beat opponents one after another, picking a perk after each. One loss ends the run. */
import { shuffle } from '../game/cards';
import { PERKS, type Perk } from '../game/perks';
import { CLASSIC, type Rules } from '../game/rules';
import type { BotId, SoloSetup } from '../net/solo';

export interface Stage { name: string; level: SoloSetup['level']; bots: BotId[]; rules?: Partial<Rules>; limit: number; boss?: Perk[]; veil?: boolean }

export const STAGES: Stage[] = [
  { name: 'The Doorman', level: 'easy', bots: ['panda'], limit: 30 },
  { name: 'The Twins', level: 'medium', bots: ['frog', 'monkey'], limit: 30 },
  { name: 'The Runner', level: 'medium', bots: ['fox'], rules: { runs: true }, limit: 30 },
  { name: 'The Magician', level: 'hard', bots: ['octopus'], limit: 30, boss: ['reach'] },
  { name: 'The Pack', level: 'hard', bots: ['wolf', 'cat'], rules: { jokers: true, lastTurn: true }, limit: 30 },
  { name: 'The Phantom', level: 'hard', bots: ['unicorn'], rules: { runs: true }, limit: 30, boss: ['armor'], veil: true },
  { name: 'The Dragon', level: 'hard', bots: ['dragon'], rules: { runs: true, jokers: true }, limit: 40, boss: ['reach', 'armor'] },
];

export interface Run {
  stage: number;
  perks: Perk[];
  /** Perks to choose from after a win. */
  offer: Perk[] | null;
  over: 'lost' | 'won' | null;
}

const KEY = 'b10-run';
const BEST = 'b10-run-best';

export const run = () => JSON.parse(localStorage.getItem(KEY) ?? 'null') as Run | null;
export const saveRun = (r: Run | null) => (r ? localStorage.setItem(KEY, JSON.stringify(r)) : localStorage.removeItem(KEY));
/** The most opponents beaten in one run. */
export const bestRun = () => Number(localStorage.getItem(BEST) ?? 0);
export const newRun = (): Run => ({ stage: 0, perks: [], offer: null, over: null });

export function stageSetup(r: Run): SoloSetup {
  const s = STAGES[r.stage];
  return {
    mode: 'gauntlet',
    level: s.level,
    bots: s.bots,
    format: 'match',
    rules: { ...CLASSIC, doubles: true, ...s.rules },
    limit: s.limit,
    venue: `run-${r.stage}`,
    perks: { you: r.perks, ...Object.fromEntries(s.boss ? [['bot0', s.boss]] : []) },
    veil: s.veil ? ['bot0'] : undefined,
  };
}

/** Where a run goes after a fight. Pure, apart from the choice of perks on offer. */
export function afterFight(r: Run, won: boolean, random: () => number = Math.random): Run {
  if (r.over || r.offer) return r;
  if (!won) return { ...r, over: 'lost' };
  if (r.stage === STAGES.length - 1) return { ...r, stage: r.stage + 1, over: 'won' };
  const spare = (Object.keys(PERKS) as Perk[]).filter((p) => !r.perks.includes(p));
  return { ...r, stage: r.stage + 1, offer: shuffle(spare, random).slice(0, 3) };
}

export const choosePerk = (r: Run, perk: Perk): Run => (r.offer?.includes(perk) ? { ...r, perks: [...r.perks, perk], offer: null } : r);

/** Files the end of a fight, once. */
export function recordFight(stage: number, won: boolean) {
  const r = run();
  if (!r || r.stage !== stage) return;
  const next = afterFight(r, won);
  saveRun(next);
  if (next.stage > bestRun()) localStorage.setItem(BEST, String(next.stage));
}
