// Signs in three throwaway players and checks the live rules allow and refuse the right things.
// Usage: node --env-file=.env.local scripts/check-rules.mjs
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, deleteUser } from 'firebase/auth';
import { get, getDatabase, goOffline, ref, serverTimestamp, set } from 'firebase/database';

const config = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  databaseURL: process.env.VITE_FIREBASE_DATABASE_URL,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

async function player(label) {
  const app = initializeApp(config, label);
  const { user } = await signInAnonymously(getAuth(app));
  return { uid: user.uid, user, db: getDatabase(app) };
}

const [host, guest, outsider] = await Promise.all(['host', 'guest', 'outsider'].map(player));
const room = 'rooms/ZZTEST';
let failures = 0;

async function expect(label, allowed, work) {
  const ok = await work().then(() => true, () => false);
  if (ok !== allowed) failures++;
  console.log(`${ok === allowed ? 'ok  ' : 'FAIL'} ${label}: ${ok ? 'allowed' : 'refused'}`);
}
const write = (who, path, value = 'x') => () => set(ref(who.db, `${room}/${path}`), value);
const read = (who, path) => () => get(ref(who.db, `${room}/${path}`));

await expect('host claims the room', true, write(host, 'hostId', host.uid));
await expect('host cannot backdate the room', false, write(host, 'created', 1));
await expect('host stamps the room', true, write(host, 'created', serverTimestamp()));
await expect('host writes meta', true, write(host, 'meta'));
await expect('host takes a seat', true, write(host, `players/${host.uid}`));
await expect('guest takes a seat', true, write(guest, `players/${guest.uid}`));
await expect('host deals to guest', true, write(host, `hands/${guest.uid}`));
await expect('host deals to self', true, write(host, `hands/${host.uid}`));
await expect('host publishes the table', true, write(host, 'public'));
await expect('host saves the game', true, write(host, 'host'));
await expect('guest reads own hand', true, read(guest, `hands/${guest.uid}`));
await expect('guest reads the table', true, read(guest, 'public'));
await expect('guest sends a move', true, write(guest, `actions/${guest.uid}`));
await expect('host reads moves', true, read(host, 'actions'));
await expect("guest reads the host's hand", false, read(guest, `hands/${host.uid}`));
await expect('guest reads all hands', false, read(guest, 'hands'));
await expect('guest reads the full game', false, read(guest, 'host'));
await expect('guest takes over the room', false, write(guest, 'hostId', guest.uid));
await expect('guest changes the table', false, write(guest, 'public'));
await expect('guest changes a hand', false, write(guest, `hands/${guest.uid}`));
await expect('guest moves as the host', false, write(guest, `actions/${host.uid}`));
await expect('outsider reads the table', false, read(outsider, 'public'));
await expect('outsider lists rooms', false, () => get(ref(outsider.db, 'rooms')));

await expect('outsider deletes a fresh room', false, () => set(ref(outsider.db, room), null));
await expect('guest restamps the room', false, write(guest, 'created', serverTimestamp()));
// A room with no stamp stands in for an old one.
await expect('host claims a second room', true, () => set(ref(host.db, 'rooms/ZZOLD/hostId'), host.uid));
await expect('outsider changes an old room', false, () => set(ref(outsider.db, 'rooms/ZZOLD/hostId'), outsider.uid));
await expect('outsider clears an old room', true, () => set(ref(outsider.db, 'rooms/ZZOLD'), null));

for (const p of [host, guest, outsider]) {
  goOffline(p.db);
  await deleteUser(p.user);
}
console.log(failures ? `${failures} rule checks failed` : 'All rule checks passed');
process.exit(failures ? 1 : 0);
