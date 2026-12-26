import { useEffect, useState } from 'react';
import { type Backend, createBackend } from '../net/backend';
import { RUDE_NAME, isRude } from '../net/names';
import { createRoom, joinRoom, paths } from '../net/room';
import { SOLO_CODE, clearSolo, createSolo, hasSoloGame, soloBackend } from '../net/solo';
import { AVATARS, saveAvatar, savedAvatar } from './avatars';
import { BotSetup } from './BotSetup';
import { savedRules } from './HouseRules';
import { savedLimit } from './MatchTotal';
import { savedTurn } from './TurnTimer';
import { Menu } from './Menu';
import { RoomView } from './RoomView';

export function App() {
  const [solo] = useState(soloBackend);
  const [playingSolo, setPlayingSolo] = useState(() => localStorage.getItem('b10-solo') !== null);
  const [backend, setBackend] = useState<Backend | null>(null);
  const [room, setRoom] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [avatar, setAvatar] = useState(savedAvatar);
  const [name, setName] = useState(() => localStorage.getItem('b10-name') ?? '');
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get('room')?.toUpperCase() ?? '');

  useEffect(() => {
    createBackend().then(async (b) => {
      const last = b.memory.getItem('b10-room');
      if (last && (await b.get(`${paths(last).players}/${b.uid}`))) setRoom(last);
      setBackend(b);
    }).catch((e: Error) => setError(navigator.onLine ? e.message : 'No connection. You can still play vs bots.'));
  }, []);

  const enter = async (action: (b: Backend, who: string) => Promise<string>) => {
    const who = name.trim();
    if (!who) return setError('Type your name first.');
    if (isRude(who)) return setError(RUDE_NAME);
    if (!backend) return;
    setBusy(true);
    setError('');
    try {
      const joined = await action(backend, `${avatar} ${who}`);
      localStorage.setItem('b10-name', who);
      backend.memory.setItem('b10-room', joined);
      history.replaceState(null, '', location.pathname);
      setRoom(joined);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // The button always answers a tap, so it can say what is missing.
  const join = () => {
    if (!name.trim()) return setError('Type your name first.');
    if (code.length !== 5) return setError('Type the 5-letter room code from the person who created the room.');
    if (!backend) return setError('Still connecting. Try again in a moment, or choose Refresh in the menu.');
    void enter(async (b, who) => { await joinRoom(b, code, who); return code; });
  };

  const leave = () => {
    backend?.memory.removeItem('b10-room');
    setRoom(null);
    setCode('');
  };

  const startSolo: Parameters<typeof BotSetup>[0]['onStart'] = async (level, bots, format, rules, limit) => {
    if (isRude(name)) return setError(RUDE_NAME);
    await createSolo(solo, `${avatar} ${name.trim() || 'You'}`, level, bots, format, rules, limit);
    localStorage.setItem('b10-solo', '1');
    setPlayingSolo(true);
  };
  const leaveSolo = async () => {
    localStorage.removeItem('b10-solo');
    setPlayingSolo(false);
    await clearSolo(solo);
  };

  // A saved bot game reopens where it stopped, even with no connection.
  useEffect(() => {
    if (playingSolo) void hasSoloGame(solo).then((found) => { if (!found) setPlayingSolo(false); });
  }, [solo, playingSolo]);

  if (playingSolo) return <RoomView key="solo" backend={solo} code={SOLO_CODE} onExit={leaveSolo} />;
  if (backend && room) return <RoomView key={room} backend={backend} code={room} onExit={leave} />;

  return (
    <main className="home">
      <Menu />
      <h1 className="logo">Below <em>10</em></h1>
      <p className="tag">Go low. Declare. Don't get caught.</p>
      <label>
        Your name
        <input value={name} maxLength={16} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="avatars" role="group" aria-label="Your avatar">
        {AVATARS.map((a) => (
          <button key={a} className={a === avatar ? 'selected' : ''} aria-pressed={a === avatar} onClick={() => { saveAvatar(a); setAvatar(a); }}>{a}</button>
        ))}
      </div>
      <button className="primary" disabled={!backend || busy} onClick={() => enter((b, who) => createRoom(b, who, savedRules(), savedLimit(), savedTurn()))}>Create room</button>
      <div className="join">
        {/* Tablet keyboards add spaces and suggestions, so keep only the letters. */}
        <input aria-label="Room code" placeholder="ROOM CODE" value={code} autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false}
          onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5)); setError(''); }} />
        <button disabled={busy} onClick={join}>Join room</button>
      </div>
      <BotSetup onStart={startSolo} />
      {error && <p className="error" role="alert">{error}</p>}
      {backend?.kind === 'local' && <p className="note">Test mode: rooms work only between tabs of this browser.</p>}
    </main>
  );
}
