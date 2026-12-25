import type { Backend } from './backend';

/**
 * Test mode: rooms live in this browser's storage, so each tab is a separate player.
 * It enforces no security and cannot connect two devices.
 */
export function localBackend(options: { prefix?: string; uid?: string; memory?: Storage } = {}): Backend {
  const PREFIX = options.prefix ?? 'b10:';
  let uid = options.uid ?? sessionStorage.getItem('b10-uid');
  if (!uid) {
    uid = Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem('b10-uid', uid);
  }

  const listeners = new Set<(path: string) => void>();
  const channel = new BroadcastChannel(PREFIX);
  const emit = (path: string) => listeners.forEach((l) => l(path));
  channel.onmessage = (e) => emit(e.data as string);
  // The message can arrive before the data does, so listen for the data landing too.
  addEventListener('storage', (e) => { if (e.key?.startsWith(PREFIX)) emit(e.key.slice(PREFIX.length)); });

  const read = (path: string) => localStorage.getItem(PREFIX + path);
  const write = (path: string, value: string | null) => {
    if (value === null) localStorage.removeItem(PREFIX + path);
    else localStorage.setItem(PREFIX + path, value);
    channel.postMessage(path);
    queueMicrotask(() => emit(path));
  };

  const subscribe = (matches: (path: string) => boolean, send: () => void) => {
    const listener = (path: string) => { if (matches(path)) send(); };
    listeners.add(listener);
    queueMicrotask(send);
    return () => { listeners.delete(listener); };
  };

  return {
    kind: 'local',
    uid,
    memory: options.memory ?? sessionStorage,
    now: () => Date.now(),
    get: async (path) => read(path),
    set: async (path, value) => write(path, value),
    stamp: async (path) => write(path, String(Date.now())),
    watch: (path, cb) => subscribe((p) => p === path, () => cb(read(path))),
    watchChildren: (path, cb) =>
      subscribe((p) => p.startsWith(path + '/'), () => {
        const out: Record<string, string> = {};
        const start = PREFIX + path + '/';
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i)!;
          if (key.startsWith(start)) out[key.slice(start.length)] = localStorage.getItem(key)!;
        }
        cb(out);
      }),
    presence: (path) => {
      const on = () => write(path, '1');
      const off = () => write(path, null);
      on();
      addEventListener('pagehide', off);
      addEventListener('pageshow', on);
      return () => {
        removeEventListener('pagehide', off);
        removeEventListener('pageshow', on);
        off();
      };
    },
  };
}
