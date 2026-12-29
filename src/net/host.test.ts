import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Backend } from './backend';
import { runHost } from './host';
import { afterGame } from '../game/night';
import { CLASSIC } from '../game/rules';
import { SOLO_CODE, createSolo } from './solo';
import { type HandState, type PublicState, TURN_MS, createRoom, joinRoom, paths, voteAgain } from './room';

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
    stamp: async (path) => void data.set(path, String(Date.now())),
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

  it('lets any player call the next round', async () => {
    vi.useFakeTimers();
    const { data, make } = memoryBackends();
    const [ana, ben] = [make('ana'), make('ben')];
    const code = await createRoom(ana, 'Ana');
    await joinRoom(ben, code, 'Ben');
    const p = paths(code);
    const table = () => JSON.parse(data.get(p.public)!) as PublicState;
    const host = await runHost(ana, code);
    host.start();
    await vi.advanceTimersByTimeAsync(0);
    // Nobody moves, so the clock plays the round out.
    for (let i = 0; i < 60 && table().status === 'playing'; i++) await vi.advanceTimersByTimeAsync(TURN_MS + 1000);
    expect(table().status).toBe('roundOver');
    await ben.set(`${p.actions}/ben`, JSON.stringify({ v: table().version, nonce: 1, next: true }));
    await vi.advanceTimersByTimeAsync(0);
    expect(table().status).toBe('playing');
    expect(table().roundNo).toBe(2);
    host.stop();
  });

  it('runs a knockout night to a champion, then starts over', async () => {
    vi.useFakeTimers();
    const { data, make } = memoryBackends();
    const [ana, ben, cy] = [make('ana'), make('ben'), make('cy')];
    const code = await createRoom(ana, 'Ana');
    await joinRoom(ben, code, 'Ben');
    await joinRoom(cy, code, 'Cy');
    const p = paths(code);
    const table = () => JSON.parse(data.get(p.public)!) as PublicState;
    const host = await runHost(ana, code);
    host.setKnockout(true);
    host.setLimit(1);
    host.start();
    await vi.advanceTimersByTimeAsync(0);
    // The clock plays for everyone.
    const finish = async () => {
      for (let i = 0; i < 300 && table().status !== 'matchOver'; i++) {
        if (table().status === 'roundOver') host.nextRound();
        await vi.advanceTimersByTimeAsync(TURN_MS + 1000);
      }
      expect(table().status).toBe('matchOver');
    };
    // A tied match knocks nobody out, so how many games a night takes is down to the cards.
    let champions = 0;
    for (let game = 0; game < 20 && !champions; game++) {
      await finish();
      const winners = table().winners;
      const stands = afterGame(table())!;
      host.rematch();
      for (const [id, who] of [['ana', ana], ['ben', ben], ['cy', cy]] as const) await voteAgain(who, code, table().version);
      await vi.advanceTimersByTimeAsync(0);
      expect(table().crown).toEqual(winners);
      // Whoever went out stays out, until a champion starts a fresh night.
      expect(table().knockout!.out).toEqual(stands.champion ? [] : stands.out);
      if (stands.champion) champions++;
    }
    expect(champions).toBe(1);
    host.stop();
  });

  it('keeps you at the table when you replay a bot game', async () => {
    vi.useFakeTimers();
    const store = new Map<string, string>();
    const memory = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) } as unknown as Storage;
    const { data, make } = memoryBackends();
    const you = { ...make('you'), memory };
    await createSolo(you, 'Ana', { level: 'medium', bots: 2, format: 'single', rules: CLASSIC });
    const p = paths(SOLO_CODE);
    const table = () => JSON.parse(data.get(p.public)!) as PublicState;
    const host = await runHost(you, SOLO_CODE);
    await vi.advanceTimersByTimeAsync(0);
    // Draw and throw the highest card until the round is over.
    for (let i = 0; i < 400 && table().status === 'playing'; i++) {
      const now = table();
      if (now.turnId === 'you') {
        const hand = JSON.parse(data.get(`${p.hands}/you`)!) as HandState;
        const card = hand.cards.filter((c) => c !== hand.drawnFromPile).sort((a, b) => (b % 13) - (a % 13))[0];
        const action = now.phase === 'draw' ? { type: 'draw', from: 'deck' } : { type: 'throw', cards: [card] };
        await you.set(`${p.actions}/you`, JSON.stringify({ v: now.version, nonce: i, action }));
      }
      await vi.advanceTimersByTimeAsync(1000);
    }
    expect(table().status).toBe('matchOver');
    host.rematch();
    await vi.advanceTimersByTimeAsync(0);
    expect(table().status).toBe('playing');
    expect(table().players.map((x) => x.id)).toContain('you');
    expect(table().players).toHaveLength(3);
    host.stop();
  });

  it('deals again once everyone has asked, not before', async () => {
    vi.useFakeTimers();
    const { data, make } = memoryBackends();
    const [ana, ben, cy] = [make('ana'), make('ben'), make('cy')];
    const code = await createRoom(ana, 'Ana');
    await joinRoom(ben, code, 'Ben');
    await joinRoom(cy, code, 'Cy');
    const p = paths(code);
    const table = () => JSON.parse(data.get(p.public)!) as PublicState;
    const host = await runHost(ana, code);
    host.setFormat('single');
    await vi.advanceTimersByTimeAsync(0);
    host.start();
    // Nobody acts, so the clock plays the round out.
    for (let i = 0; i < 40 && table()?.status !== 'matchOver'; i++) await vi.advanceTimersByTimeAsync(TURN_MS + 1000);
    const finished = table().version;

    await voteAgain(ana, code, finished);
    await voteAgain(ben, code, finished);
    await vi.advanceTimersByTimeAsync(0);
    expect(table().status).toBe('matchOver');
    await voteAgain(cy, code, finished);
    await vi.advanceTimersByTimeAsync(0);
    expect(table().status).toBe('playing');
    expect(table().players).toHaveLength(3);
    host.stop();
  });
});
