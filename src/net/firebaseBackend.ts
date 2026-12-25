import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getDatabase, onDisconnect, onValue, ref, remove, get, serverTimestamp, set } from 'firebase/database';
import type { Backend } from './backend';

export async function firebaseBackend(): Promise<Backend> {
  const env = import.meta.env;
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL: env.VITE_FIREBASE_DATABASE_URL,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  });
  const auth = getAuth(app);
  await auth.authStateReady();
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  const db = getDatabase(app);

  let offset = 0;
  onValue(ref(db, '.info/serverTimeOffset'), (s) => { offset = s.val() ?? 0; });

  return {
    kind: 'firebase',
    uid: user.uid,
    memory: localStorage,
    now: () => Date.now() + offset,
    get: async (path) => (await get(ref(db, path))).val(),
    set: (path, value) => set(ref(db, path), value),
    stamp: (path) => set(ref(db, path), serverTimestamp()),
    watch: (path, cb) => onValue(ref(db, path), (s) => cb(s.val())),
    watchChildren: (path, cb) => onValue(ref(db, path), (s) => cb(s.val() ?? {})),
    presence: (path) => {
      const node = ref(db, path);
      const stop = onValue(ref(db, '.info/connected'), (s) => {
        if (s.val() === true) void onDisconnect(node).remove().then(() => set(node, '1'));
      });
      return () => {
        stop();
        void remove(node);
      };
    },
  };
}
