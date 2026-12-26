import type { Level } from '../game/bot';
import type { Format } from '../game/engine';
import type { Rules } from '../game/rules';
import type { Backend } from './backend';
import { localBackend } from './localBackend';
import { type Meta, type Seat, paths } from './room';

export const SOLO_CODE = 'SOLO';
const NAMES = ['🦊 Ada', '🐼 Max', '🐸 Kit', '🦉 Nova', '🐯 Rex', '🐙 Ivy', '🦁 Leo'];

/** Bot games are stored on this device only, so they work with no connection. */
export const soloBackend = () => localBackend({ prefix: 'b10solo:', uid: 'you', memory: localStorage });

export const hasSoloGame = (backend: Backend) => backend.get(paths(SOLO_CODE).meta).then((m) => m !== null);

export async function clearSolo(backend: Backend) {
  const p = paths(SOLO_CODE);
  await Promise.all([p.meta, p.host, p.public, p.hostId].map((path) => backend.set(path, null)));
}

export async function createSolo(backend: Backend, name: string, level: Level, bots: number, format: Format, rules: Rules, limit?: number) {
  await clearSolo(backend);
  const p = paths(SOLO_CODE);
  // Drop seats left from an earlier game with more bots.
  await Promise.all(NAMES.map((_, i) => backend.set(`${p.players}/bot${i}`, null)));
  await backend.set(p.hostId, backend.uid);
  await backend.set(p.meta, JSON.stringify({ status: 'lobby', format, bots: level, rules, limit } satisfies Meta));
  const seat = (id: string, value: Seat) => backend.set(`${p.players}/${id}`, JSON.stringify(value));
  await seat(backend.uid, { name, joinedAt: 0 });
  for (let i = 0; i < bots; i++) {
    await seat(`bot${i}`, { name: NAMES[i], joinedAt: i + 1, bot: true });
    await backend.set(`${p.online}/bot${i}`, '1');
  }
}
