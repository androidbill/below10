import { useEffect, useState } from 'react';
import { type Backend, createBackend } from '../net/backend';
import { RUDE_NAME, isRude } from '../net/names';
import { createRoom, joinRoom, paths } from '../net/room';
import { SOLO_CODE, clearSolo, createSolo, hasSoloGame, soloBackend } from '../net/solo';
import { savedRules } from './HouseRules';
import { Home } from './Home';
import { savedLimit } from './MatchTotal';
import { type AvatarId, fullName, saveAvatar, saveName, savedAvatar, savedName } from './players';
import { TOUR } from './progress';
import { RoomView } from './RoomView';
import { Confirm } from './Sheet';
import { type BotChoice, Friends, QuickGame, Tour } from './Screens';
import { applyFelt, savedFelt } from './theme';
import { savedTurn } from './TurnTimer';

export type Screen = 'home' | 'tour' | 'quick' | 'friends';

/** The room code in an invite link, if the app was opened with one. */
const invited = () => (new URLSearchParams(location.search).get('room') ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);

export function App() {
  const [solo] = useState(soloBackend);
  const [invite] = useState(invited);
  // A saved bot game reopens where it stopped, unless an invite is waiting.
  const [playingSolo, setPlayingSolo] = useState(() => !invite && localStorage.getItem('b10-solo') !== null);
  const [savedGame, setSavedGame] = useState(() => localStorage.getItem('b10-solo') !== null);
  const [soloRun, setSoloRun] = useState(0);
  const [backend, setBackend] = useState<Backend | null>(null);
  const [room, setRoom] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>(invite ? 'friends' : 'home');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [avatar, setAvatar] = useState<AvatarId>(savedAvatar);
  const [name, setName] = useState(savedName);
  const [code, setCode] = useState(invite);
  /** A new game waiting for the player to agree to drop the saved one. */
  const [replacing, setReplacing] = useState<(() => void) | null>(null);

  useEffect(() => {
    createBackend().then(async (b) => {
      const last = b.memory.getItem('b10-room');
      // An invite to another room wins over the one remembered.
      if (last && (!invite || invite === last) && (await b.get(`${paths(last).players}/${b.uid}`))) setRoom(last);
      setBackend(b);
    }).catch((e: Error) => setError(navigator.onLine ? e.message : 'No connection. You can still play against bots.'));
  }, [invite]);

  const go = (next: Screen) => { setError(''); setScreen(next); };
  const profile = (nextName: string, nextAvatar: AvatarId) => {
    setName(nextName);
    saveName(nextName);
    setAvatar(nextAvatar);
    saveAvatar(nextAvatar);
  };

  const enter = async (action: (b: Backend, who: string) => Promise<string>) => {
    const who = name.trim();
    if (!who) return setError('Type your name first.');
    if (isRude(who)) return setError(RUDE_NAME);
    if (!backend) return setError('Still connecting. Try again in a moment, or choose Refresh in the menu.');
    setBusy(true);
    setError('');
    try {
      const joined = await action(backend, fullName(avatar, who));
      backend.memory.setItem('b10-room', joined);
      history.replaceState(null, '', location.pathname);
      setRoom(joined);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const create = () => void enter((b, who) => createRoom(b, who, savedRules(), savedLimit(), savedTurn()));
  // The button always answers a tap, so it can say what is missing.
  const join = () => {
    if (!name.trim()) return setError('Type your name first.');
    if (code.length !== 5) return setError('Type the 5-letter room code from the person who created the room.');
    void enter(async (b, who) => { await joinRoom(b, code, who); return code; });
  };

  const leaveRoom = () => {
    backend?.memory.removeItem('b10-room');
    setRoom(null);
    setCode('');
    setScreen('home');
  };

  const launch = async (choice: BotChoice) => {
    if (isRude(name)) return setError(RUDE_NAME);
    const who = fullName(avatar, name.trim() || 'You');
    // Unmount the old table first, so its dealer can't write over the new game.
    setPlayingSolo(false);
    await new Promise((done) => setTimeout(done, 0));
    await createSolo(solo, who, choice.level, choice.bots, choice.format, choice.rules, choice.limit, choice.venue);
    localStorage.setItem('b10-solo', '1');
    setSavedGame(true);
    setSoloRun((n) => n + 1);
    setPlayingSolo(true);
  };
  const start = (choice: BotChoice) => {
    if (savedGame) setReplacing(() => () => void launch(choice));
    else void launch(choice);
  };
  const startVenue = (index: number) => {
    const v = TOUR[index];
    return { level: v.level, bots: v.opponents, format: 'match' as const, rules: v.rules, limit: v.limit, venue: v.id };
  };

  /** Back to the menus. A finished game is thrown away; one in progress is kept. */
  const leaveSolo = async (finished: boolean, to: Screen) => {
    setPlayingSolo(false);
    applyFelt(savedFelt());
    setScreen(to);
    if (finished) {
      localStorage.removeItem('b10-solo');
      setSavedGame(false);
      await clearSolo(solo);
    }
  };

  useEffect(() => {
    if (playingSolo) void hasSoloGame(solo).then((found) => { if (!found) { setPlayingSolo(false); setSavedGame(false); localStorage.removeItem('b10-solo'); } });
  }, [solo, playingSolo]);

  if (playingSolo) {
    return <RoomView key={`solo-${soloRun}`} backend={solo} code={SOLO_CODE} onExit={leaveSolo} onVenue={(i) => void launch(startVenue(i))} />;
  }
  if (backend && room) return <RoomView key={room} backend={backend} code={room} onExit={leaveRoom} />;

  return (
    <>
      {screen === 'home' && (
        <Home name={name} avatar={avatar} onProfile={profile} go={go} error={error}
          onContinue={savedGame ? () => setPlayingSolo(true) : undefined} />
      )}
      {screen === 'tour' && <Tour onBack={() => go('home')} onPlay={(i) => start(startVenue(i))} />}
      {screen === 'quick' && <QuickGame onBack={() => go('home')} onStart={start} />}
      {screen === 'friends' && (
        <Friends name={name} avatar={avatar} onProfile={profile} onBack={() => go('home')} busy={busy} error={error} code={code}
          onCode={(v) => { setCode(v); setError(''); }} onCreate={create} onJoin={join} testMode={backend?.kind === 'local'} />
      )}
      {replacing && (
        <Confirm title="Start a new game?" text="You have a game in progress. Starting another one ends it." yes="Start new game"
          onYes={() => { replacing(); setReplacing(null); }} onNo={() => setReplacing(null)} />
      )}
    </>
  );
}
