import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Backend } from './backend';
import { runHost } from './host';
import { type HandState, type PublicState, TURN_MS, createRoom, joinRoom, paths } from './room';

function memoryBackends() {
  const data = new Map<string, string>();
  const listeners = new Set<() => void>();
  const children = (path: string) =>
    Object.fromEntries([...data].filter(([k]) => k.startsWith(path + '/')).map(([k, v]) => [k.slice(path.length + 1), v]));
  const make = (uid: string): Backend => ({
    kind: 'local',
    uid,
    memory: null as unknown as Storage,
    now: () => Date.now(),
    get: async (path) => data.get(path) ?? null,
    set: async (path, value) => {
      if (value === null) data.delete(path);
      else data.set(path, value);
      queueMicrotask(() => listeners.forEach((l) => l()));
    },
    watch: () => () => {},
    watchChildren: (path, cb) => {
      let last = '';
      const send = () => {
        const next = JSON.stringify(children(path));
        if (next !== last) { last = next; cb(JSON.parse(next)); }
      };
      listeners.add(send);
      queueMicrotask(() => { last = ''; send(); });
      return () => { listeners.delete(send); };
    },
    presence: () => () => {},
  });
  return { data, make };
}

describe('host', () => {
  afterEach(() => vi.useRealTimers());

  it('seats players, deals, takes moves, and plays for a player who runs out of time', async () => {
    vi.useFakeTimers();
    const { data, make } = memoryBackends();
    const ana = make('ana');
    const ben = make('ben');
    const code = await createRoom(ana, 'Ana');
    await joinRoom(ben, code, 'Ben');
    await expect(joinRoom(ben, 'ZZZZZ', 'Ben')).rejects.toThrow('No room');

    const p = paths(code);
    const read = <T,>(path: string) => JSON.parse(data.get(path)!) as T;
    const host = await runHost(ana, code);
    await vi.advanceTimersByTimeAsync(0);
    host.start();
    await vi.advanceTimersByTimeAsync(0);
    await expect(joinRoom(make('cy'), code, 'Cy')).rejects.toThrow('already started');

    let pub = read<PublicState>(p.public);
    expect(read<HandState>(`${p.hands}/ben`).cards).toHaveLength(7);
    const first = pub.turnId;
    const mover = first === 'ana' ? ana : ben;
    await mover.set(`${p.actions}/${first}`, JSON.stringify({ v: pub.version, nonce: 1, action: { type: 'draw', from: 'deck' } }));
    await vi.advanceTimersByTimeAsync(0);
    expect(read<HandState>(`${p.hands}/${first}`).cards).toHaveLength(8);
    expect(read<PublicState>(p.public).deadline).toBe(pub.deadline);
    // A card drawn from the deck is told to its holder only.
    expect(read<HandState>(`${p.hands}/${first}`).drawn).not.toBeNull();
    expect(read<PublicState>(p.public).moves[first]).toEqual({ from: 'deck', took: null, threw: [] });

    await vi.advanceTimersByTimeAsync(TURN_MS + 1000);
    pub = read<PublicState>(p.public);
    expect(pub.turnId).not.toBe(first);
    expect(read<HandState>(`${p.hands}/${first}`).cards.length).toBeLessThanOrEqual(7);
    host.stop();
  });
});
