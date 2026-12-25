/** A tiny string-valued tree store. Firebase and the local test mode both provide it. */
export interface Backend {
  kind: 'firebase' | 'local';
  uid: string;
  get(path: string): Promise<string | null>;
  set(path: string, value: string | null): Promise<void>;
  /** Records the server's time at `path`, for the database rules to read. */
  stamp(path: string): Promise<void>;
  watch(path: string, cb: (value: string | null) => void): () => void;
  watchChildren(path: string, cb: (children: Record<string, string>) => void): () => void;
  /** Marks `path` while this device is connected. Returns a function that clears it. */
  presence(path: string): () => void;
  now(): number;
  /** Where this device remembers its current room. */
  memory: Storage;
}

export async function createBackend(): Promise<Backend> {
  if (import.meta.env.VITE_FIREBASE_API_KEY) return (await import('./firebaseBackend')).firebaseBackend();
  return (await import('./localBackend')).localBackend();
}
