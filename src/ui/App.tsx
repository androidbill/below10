import { useEffect, useState } from 'react';
import { type Backend, createBackend } from '../net/backend';
import { createRoom, joinRoom, paths } from '../net/room';
import { Menu } from './Menu';
import { RoomView } from './RoomView';

export function App() {
  const [backend, setBackend] = useState<Backend | null>(null);
  const [room, setRoom] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState(() => localStorage.getItem('b10-name') ?? '');
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get('room')?.toUpperCase() ?? '');

  useEffect(() => {
    createBackend().then(async (b) => {
      const last = b.memory.getItem('b10-room');
      if (last && (await b.get(`${paths(last).players}/${b.uid}`))) setRoom(last);
      setBackend(b);
    }).catch((e: Error) => setError(e.message));
  }, []);

  const enter = async (action: (b: Backend, who: string) => Promise<string>) => {
    const who = name.trim();
    if (!who) return setError('Type your name first.');
    if (!backend) return;
    setBusy(true);
    setError('');
    try {
      const joined = await action(backend, who);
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

  const leave = () => {
    backend?.memory.removeItem('b10-room');
    setRoom(null);
    setCode('');
  };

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
      <button className="primary" disabled={!backend || busy} onClick={() => enter(createRoom)}>Create room</button>
      <div className="join">
        <input aria-label="Room code" placeholder="CODE" value={code} maxLength={5} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <button disabled={!backend || busy || code.length !== 5} onClick={() => enter(async (b, who) => { await joinRoom(b, code, who); return code; })}>Join room</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {backend?.kind === 'local' && <p className="note">Test mode: rooms work only between tabs of this browser.</p>}
    </main>
  );
}
