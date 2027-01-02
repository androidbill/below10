import { useEffect, useState } from 'react';
import { type Backend, createBackend } from '../net/backend';
import { RUDE_NAME, isRude } from '../net/names';
import { createRoom, joinRoom, paths } from '../net/room';
import { DAILY_CODE, RUN_CODE, SOLO_CODE, clearSolo, createSolo, hasSoloGame, soloBackend } from '../net/solo';
import { savedRules } from './HouseRules';
import { TableSetup } from './TableSetup';
import { Home } from './Home';
import { savedLimit } from './MatchTotal';
import { type AvatarId, fullName, saveAvatar, saveName, savedAvatar, savedName } from './players';
import { TOUR } from './progress';
import { RoomView } from './RoomView';
import { Confirm } from './Sheet';
import { type BotChoice, DailyScreen, Friends, Gauntlet, League, QuickGame, Tour } from './Screens';
import { daily, dailySetup, finishDaily, startDaily } from './daily';
import { dayNumber } from './day';
import { STAGES, run, stageSetup } from './gauntlet';
import { applyFelt, savedFelt } from './theme';
import { savedTurn } from './TurnTimer';

export type Screen = 'home' | 'tour' | 'quick' | 'friends' | 'daily' | 'gauntlet' | 'league';

/** The bot game on screen when the app was last closed. Older versions stored "1". */
const openGame = () => {
  const code = localStorage.getItem('b10-open');
  if (code) return code;
  return localStorage.getItem('b10-solo') !== null && localStorage.getItem('b10-open') === null ? SOLO_CODE : null;
};

/** The room code in an invite link, if the app was opened with one. */
const invited = () => (new URLSearchParams(location.search).get('room') ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);

export function App() {
  const [solo] = useState(soloBackend);
  const [invite] = useState(invited);
  // A bot game left open reopens where it stopped, unless an invite is waiting.
  const [playing, setPlaying] = useState<string | null>(() => (invite ? null : openGame()));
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

  const open = (slot: string | null) => {
    localStorage.setItem('b10-open', slot ?? '');
    setPlaying(slot);
  };
  const launch = async (choice: BotChoice, slot = SOLO_CODE) => {
    if (isRude(name)) return setError(RUDE_NAME);
    const who = fullName(avatar, name.trim() || 'You');
    // Unmount the old table first, so its dealer can't write over the new game.
    setPlaying(null);
    await new Promise((done) => setTimeout(done, 0));
    await createSolo(solo, who, choice, slot);
    if (slot === SOLO_CODE) {
      localStorage.setItem('b10-solo', '1');
      setSavedGame(true);
    }
    setSoloRun((n) => n + 1);
    open(slot);
  };
  const start = (choice: BotChoice) => {
    if (savedGame) setReplacing(() => () => void launch(choice));
    else void launch(choice);
  };
  const startVenue = (index: number): BotChoice => {
    const v = TOUR[index];
    return {
      level: v.level, bots: v.opponents, format: 'match', rules: v.rules, limit: v.limit, venue: v.id,
      perks: v.boss && { bot0: v.boss.perks }, veil: v.boss?.veil ? ['bot0'] : undefined,
    };
  };

  /** A Tour table or Gauntlet fight waiting for its settings. */
  const [setting, setSetting] = useState<{ title: string; setup: BotChoice; deal: (setup: BotChoice) => void } | null>(null);
  const setUp = (index: number, deal: (setup: BotChoice) => void) => setSetting({ title: TOUR[index].name, setup: startVenue(index), deal });

  /** Carries on with a saved fight or deal, or deals a new one. */
  const resume = async (slot: string, venue: string, choice: BotChoice) => {
    const saved = await solo.get(paths(slot).meta);
    if (saved && (JSON.parse(saved) as { venue?: string }).venue === venue) return open(slot);
    await launch(choice, slot);
  };
  const playDaily = async () => {
    const day = dayNumber();
    const choice = dailySetup(day);
    const today = daily(day);
    if (today?.result) return;
    if (!today) {
      if (isRude(name)) return setError(RUDE_NAME);
      await clearSolo(solo, DAILY_CODE);
      startDaily(day);
    } else if (!(await hasSoloGame(solo, DAILY_CODE))) {
      // The saved cards are gone, and there is only one try.
      finishDaily('quit');
      return setScreen('home');
    }
    await resume(DAILY_CODE, choice.venue!, choice);
  };
  const fight = async () => {
    const r = run();
    if (!r || r.over || r.offer) return;
    const setup = stageSetup(r);
    const saved = await solo.get(paths(RUN_CODE).meta);
    // A fight already under way keeps the settings it was dealt with.
    if (saved && (JSON.parse(saved) as { venue?: string }).venue === setup.venue) return open(RUN_CODE);
    setSetting({ title: STAGES[r.stage].name, setup, deal: (chosen) => void launch(chosen, RUN_CODE) });
  };

  /** Back to the menus. A finished game is thrown away; one in progress is kept. */
  const leaveSolo = async (finished: boolean, to: Screen) => {
    const slot = playing ?? SOLO_CODE;
    open(null);
    applyFelt(savedFelt());
    setScreen(to);
    if (finished) {
      if (slot === SOLO_CODE) {
        localStorage.removeItem('b10-solo');
        setSavedGame(false);
      }
      await clearSolo(solo, slot);
    }
  };

  useEffect(() => {
    if (!playing) return;
    void hasSoloGame(solo, playing).then((found) => {
      if (found) return;
      open(null);
      if (playing === SOLO_CODE) {
        setSavedGame(false);
        localStorage.removeItem('b10-solo');
      }
    });
  }, [solo, playing]);

  const settings = setting && (
    <TableSetup title={setting.title} setup={setting.setup} onClose={() => setSetting(null)}
      onDeal={(chosen) => { setSetting(null); setting.deal(chosen); }} />
  );

  if (playing) {
    return (
      <>
        <RoomView key={`${playing}-${soloRun}`} backend={solo} code={playing} onExit={leaveSolo} onVenue={(i) => setUp(i, (chosen) => void launch(chosen))} />
        {settings}
      </>
    );
  }
  if (backend && room) return <RoomView key={room} backend={backend} code={room} onExit={leaveRoom} />;

  return (
    <>
      {screen === 'home' && (
        <Home name={name} avatar={avatar} onProfile={profile} go={go} error={error}
          onContinue={savedGame ? () => open(SOLO_CODE) : undefined} />
      )}
      {screen === 'tour' && <Tour onBack={() => go('home')} onPlay={(i) => setUp(i, start)} />}
      {screen === 'quick' && <QuickGame onBack={() => go('home')} onStart={start} />}
      {screen === 'daily' && <DailyScreen onBack={() => go('home')} onPlay={() => void playDaily()} />}
      {screen === 'gauntlet' && <Gauntlet onBack={() => go('home')} onFight={() => void fight()} />}
      {settings}
      {screen === 'league' && <League me={fullName(avatar, name.trim())} onBack={() => go('friends')} />}
      {screen === 'friends' && (
        <Friends name={name} avatar={avatar} onProfile={profile} onBack={() => go('home')} onLeague={() => go('league')} busy={busy} error={error} code={code}
          onCode={(v) => { setCode(v); setError(''); }} onCreate={create} onJoin={join} testMode={backend?.kind === 'local'} />
      )}
      {replacing && (
        <Confirm title="Start a new game?" text="You have a game in progress. Starting another one ends it." yes="Start new game"
          onYes={() => { replacing(); setReplacing(null); }} onNo={() => setReplacing(null)} />
      )}
    </>
  );
}
