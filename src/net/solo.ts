import type { Level } from '../game/bot';
import type { Format } from '../game/engine';
import type { Rules } from '../game/rules';
import type { Backend } from './backend';
import { localBackend } from './localBackend';
import { type Meta, type Seat, paths } from './room';

/** Each kind of bot game is saved separately, so one doesn't overwrite another. */
export const SOLO_CODE = 'SOLO';
export const DAILY_CODE = 'DAILY';
export const RUN_CODE = 'RUN';
/** Every computer player, by portrait. */
export const BOTS = {
  fox: 'Ada', panda: 'Max', frog: 'Kit', owl: 'Nova', tiger: 'Rex', octopus: 'Ivy', lion: 'Leo',
  monkey: 'Momo', wolf: 'Sable', unicorn: 'Luna', dragon: 'Ember', cat: 'Jinx',
} as const;
export type BotId = keyof typeof BOTS;
/** Who sits down, in order, when nobody in particular is asked for. */
export const DEFAULT_BOTS: BotId[] = ['fox', 'panda', 'frog', 'owl', 'tiger', 'octopus', 'lion'];
const MOST_BOTS = 7;

/** Everything that decides what a bot game is like. Perks are keyed by seat: "you", "bot0" and so on. */
export type SoloSetup = Pick<Meta, 'rules' | 'limit' | 'venue' | 'mode' | 'seed' | 'rounds' | 'perks' | 'veil'> & {
  level: Level;
  bots: number | BotId[];
  format: Format;
  rules: Rules;
};

/** Bot games are stored on this device only, so they work with no connection. */
export const soloBackend = () => localBackend({ prefix: 'b10solo:', uid: 'you', memory: localStorage });

export const hasSoloGame = (backend: Backend, code = SOLO_CODE) => backend.get(paths(code).meta).then((m) => m !== null);

export async function clearSolo(backend: Backend, code = SOLO_CODE) {
  const p = paths(code);
  await Promise.all([p.meta, p.host, p.public, p.hostId, `${p.hands}/${backend.uid}`].map((path) => backend.set(path, null)));
}

export async function createSolo(backend: Backend, name: string, setup: SoloSetup, code = SOLO_CODE) {
  await clearSolo(backend, code);
  const p = paths(code);
  const { level, bots, ...rest } = setup;
  // Drop seats left from an earlier game with more bots.
  await Promise.all(Array.from({ length: MOST_BOTS }, (_, i) => backend.set(`${p.players}/bot${i}`, null)));
  await backend.set(p.hostId, backend.uid);
  await backend.set(p.meta, JSON.stringify({ status: 'lobby', ...rest, bots: level } satisfies Meta));
  const seat = (id: string, value: Seat) => backend.set(`${p.players}/${id}`, JSON.stringify(value));
  await seat(backend.uid, { name, joinedAt: 0 });
  // A bot never wears the same portrait as the player.
  const mine = name.startsWith('~') ? name.slice(1, name.indexOf(' ')) : '';
  const spare = (Object.keys(BOTS) as BotId[]).filter((id) => !DEFAULT_BOTS.includes(id));
  const line = typeof bots === 'number' ? [...DEFAULT_BOTS, ...spare].filter((id) => id !== mine).slice(0, bots) : bots;
  for (const [i, id] of line.entries()) {
    await seat(`bot${i}`, { name: `~${id} ${BOTS[id]}`, joinedAt: i + 1, bot: true });
    await backend.set(`${p.online}/bot${i}`, '1');
  }
}
