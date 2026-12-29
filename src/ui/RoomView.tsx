import { useEffect, useMemo, useState } from 'react';
import { MIN_PLAYERS, SCORE_LIMIT } from '../game/engine';
import { CLASSIC, type Rules, maxPlayers } from '../game/rules';
import type { Backend } from '../net/backend';
import { isRude } from '../net/names';
import { type Request, TURN_SECONDS, paths, voteAgain } from '../net/room';
import type { Screen } from './App';
import { Face } from './art/Avatar';
import { Icon } from './art/Icon';
import { HouseRules, saveRules } from './HouseRules';
import { MatchTotal, saveLimit } from './MatchTotal';
import { MenuButton } from './Menu';
import { rivals } from './night';
import { fullName, parseName, plainName } from './players';
import { Rename } from './Rename';
import { TOUR, type Venue } from './progress';
import { finishDaily } from './daily';
import { STAGES, recordFight } from './gauntlet';
import { useReactions } from './Reactions';
import { Results } from './Results';
import { Confirm } from './Sheet';
import { Table } from './Table';
import { applyFelt, savedFelt } from './theme';
import { TurnTimer, saveTurn } from './TurnTimer';
import { useGameSounds } from './useGameSounds';
import { useRoom } from './useRoom';

export function RoomView({ backend, code, onExit, onVenue }: {
  backend: Backend;
  code: string;
  onExit: (finished: boolean, to: Screen) => void;
  onVenue?: (index: number) => void;
}) {
  const { hostId, isHost, meta, seats: ownSeats, online, game: ownGame, hand, host } = useRoom(backend, code);
  // The creator's choice of name wins over the player's own, on every screen.
  const names = meta?.names;
  const seats = useMemo(() => renamed(ownSeats, names), [ownSeats, names]);
  const game = useMemo(() => ownGame && { ...ownGame, players: renamed(ownGame.players, names) }, [ownGame, names]);
  const [renaming, setRenaming] = useState<string | null>(null);
  const me = backend.uid;
  useGameSounds(game, me);
  const reactions = useReactions(backend, code, online, seats);
  const [leaving, setLeaving] = useState(false);

  const mode = meta?.mode;
  // Which Gauntlet fight this is, from a venue like "run-3".
  const stage = mode === 'gauntlet' ? Number(meta!.venue!.split('-')[1]) : undefined;
  const venue: Venue | undefined = TOUR.find((v) => v.id === meta?.venue);
  const title = mode === 'daily' ? `Daily Deal · Day ${meta!.venue!.split('-')[1]}` : stage !== undefined ? STAGES[stage].name : venue?.name;
  const felt = venue?.felt ?? (mode === 'daily' ? 'sapphire' : mode === 'gauntlet' ? 'amethyst' : undefined);
  // Each venue on the tour has its own colours.
  useEffect(() => {
    applyFelt(felt ?? savedFelt());
    return () => applyFelt(savedFelt());
  }, [felt]);

  const solo = !!meta?.bots || code === 'SOLO' || code === 'DAILY' || code === 'RUN';
  // A Gauntlet fight is also over once you're put out, so it must not be saved for later.
  const over = game?.status === 'matchOver' || (mode === 'gauntlet' && !!game?.players.find((p) => p.id === me)?.eliminated);

  /** Back to the main menu. A host leaving ends the game for everyone. */
  const exit = (to: Screen = 'home') => {
    if (!solo) {
      if (isHost && meta) void backend.set(paths(code).meta, JSON.stringify({ ...meta, status: 'ended' }));
      // Giving up the seat stops the others waiting for this player.
      else if (meta?.status === 'lobby' || over) void backend.set(`${paths(code).players}/${me}`, null);
    }
    onExit(over, to);
  };

  const menu = <MenuButton onHome={solo ? () => exit() : undefined} onLeave={solo && over ? undefined : () => setLeaving(true)} />;

  const hostAway = hostId !== null && !isHost && !online[hostId] && meta?.status !== 'ended';

  let body;
  if (!meta) body = <Waiting text="Connecting" menu={menu} />;
  else if (meta.status === 'ended' && !isHost) body = <Over text="The host ended the game." onMenu={() => onExit(false, 'home')} />;
  else if (game?.status === 'playing' && !game.players.some((p) => p.id === me)) body = <Over text="A new game started without you." onMenu={() => exit()} />;
  else if (meta.bots && !game) body = <Waiting text="Shuffling" menu={menu} />;
  else if (meta.status === 'lobby' || !game) {
    body = (
      <Lobby
        menu={menu}
        onBack={() => setLeaving(true)}
        code={code}
        seats={seats}
        online={online}
        me={me}
        hostId={hostId}
        format={meta.format}
        rules={meta.rules ?? CLASSIC}
        turn={meta.turn ?? TURN_SECONDS}
        onTurn={(s) => { saveTurn(s); host.current?.setTurn(s); }}
        limit={meta.limit ?? SCORE_LIMIT}
        onLimit={(n) => { saveLimit(n); host.current?.setLimit(n); }}
        onRules={(r) => { saveRules(r); host.current?.setRules(r); }}
        knockout={!!meta.knockout}
        stake={meta.stake ?? ''}
        onStake={(s) => host.current?.setStake(s)}
        onFormat={(f) => {
          host.current?.setKnockout(f === 'knockout');
          if (f !== 'knockout') host.current?.setFormat(f);
        }}
        onStart={() => host.current?.start()}
        onRename={setRenaming}
      />
    );
  } else if (game.status === 'playing') {
    body = <Table key={game.roundNo} backend={backend} code={code} game={game} hand={hand} online={online} seats={seats} react={reactions.bar} menu={menu} venue={title} stake={solo ? undefined : meta.stake} onThrow={reactions.throwAt} onRename={isHost && !solo ? setRenaming : undefined} />;
  } else {
    body = (
      <Results key={game.version} game={game} me={me} isHost={isHost}
        code={code}
        stake={solo ? undefined : meta.stake}
        solo={solo}
        level={meta.bots}
        mode={mode}
        stage={stage}
        venue={venue}
        seats={seats}
        online={online}
        menu={menu}
        onNext={() => {
          if (isHost) host.current?.nextRound();
          else void backend.set(`${paths(code).actions}/${me}`, JSON.stringify({ v: game.version, nonce: Date.now(), next: true } satisfies Request));
        }}
        onVote={() => void voteAgain(backend, code, game.version)}
        onRematch={() => host.current?.rematch()}
        onMenu={exit}
        onVenue={onVenue}
        react={reactions.bar}
      />
    );
  }

  return (
    <>
      {body}
      {hostAway && <p className="banner" role="status">The host is away. The game is paused.</p>}
      {reactions.layer}
      {renaming && (
        <Rename name={seats.find((s) => s.id === renaming)?.name ?? ''} onClose={() => setRenaming(null)}
          onSave={(name) => host.current?.rename(renaming, name)} />
      )}
      {leaving && (
        <Confirm
          title={mode === 'daily' ? "Give up today's deal?" : mode === 'gauntlet' ? 'End your run?' : solo ? 'End this game?' : 'Leave the table?'}
          text={mode === 'daily' ? 'You only get one try. Choose Main menu instead to carry on later.'
            : mode === 'gauntlet' ? 'Giving up this fight ends the run. Choose Main menu instead to carry on later.'
              : solo ? 'It will not be saved. Choose Main menu instead to carry on later.' : isHost ? 'You are the host. Leaving ends this game for everyone.' : 'The game carries on without you.'}
          yes={solo ? 'End game' : 'Leave'}
          onYes={() => {
            if (!solo) return exit();
            // A finished one has already been filed, and filing is only counted once.
            if (mode === 'daily') finishDaily('quit');
            if (stage !== undefined) recordFight(stage, false);
            onExit(true, mode === 'gauntlet' ? 'gauntlet' : 'home');
          }}
          onNo={() => setLeaving(false)}
        />
      )}
    </>
  );
}

function renamed<T extends { id: string; name: string }>(people: T[], names?: Record<string, string>): T[] {
  return people.map((p) => (names?.[p.id] ? { ...p, name: fullName(parseName(p.name).avatar, names[p.id]) } : p));
}

function Waiting({ text, menu }: { text: string; menu: React.ReactNode }) {
  return (
    <main className="page waiting">
      <header className="topbar"><span />{menu}</header>
      <div className="shuffler" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="card back" />)}</div>
      <p className="muted centre">{text}…</p>
    </main>
  );
}

function Over({ text, onMenu }: { text: string; onMenu: () => void }) {
  return (
    <main className="page waiting">
      <p className="centre">{text}</p>
      <button className="btn gold" onClick={onMenu}>Main menu</button>
    </main>
  );
}

const STAKES = ['Makes the tea', 'Does the washing up', 'Buys the next round', 'Sings a song'];

/** The host's forfeit for whoever comes last. */
function Stake({ value, onChange }: { value: string; onChange: (s: string) => void }) {
  const [text, setText] = useState(value);
  const set = (next: string) => {
    setText(next);
    if (!isRude(next)) onChange(next.trim());
  };
  return (
    <section className="stake">
      <p className="eyebrow">Loser's forfeit (optional)</p>
      <input value={text} maxLength={40} placeholder="Nothing at stake" aria-label="Forfeit for last place" onChange={(e) => set(e.target.value)} />
      <div className="chips">
        {STAKES.map((s) => <button key={s} className={`chip${value === s ? ' on' : ''}`} onClick={() => set(value === s ? '' : s)}>{s}</button>)}
      </div>
    </section>
  );
}

function Lobby(props: {
  menu: React.ReactNode;
  onBack: () => void;
  code: string;
  seats: { id: string; name: string }[];
  online: Record<string, string>;
  me: string;
  hostId: string | null;
  format: 'match' | 'single';
  turn: number;
  onTurn: (s: number) => void;
  limit: number;
  onLimit: (n: number) => void;
  rules: Rules;
  onRules: (r: Rules) => void;
  onFormat: (f: 'match' | 'single' | 'knockout') => void;
  knockout: boolean;
  stake: string;
  onStake: (s: string) => void;
  onStart: () => void;
  onRename: (id: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}${location.pathname}?room=${props.code}`;
  const isHost = props.me === props.hostId;
  const limit = maxPlayers(props.rules);
  const seats = props.seats.slice(0, limit);
  const met = rivals();
  const share = async () => {
    if (navigator.share) return void navigator.share({ title: 'Below 10', url: link }).catch(() => {});
    await navigator.clipboard.writeText(link).then(() => setCopied(true), () => {});
  };
  return (
    <main className="page">
      <header className="topbar">
        <button className="round" aria-label="Back" onClick={props.onBack}><Icon name="back" /></button>
        <h1>Private table</h1>
        {props.menu}
      </header>
      <section className="ticket">
        <p className="eyebrow">Room code</p>
        <p className="code" aria-label={props.code}>{[...props.code].map((c, i) => <span key={i} style={{ animationDelay: `${i * 70}ms` }}>{c}</span>)}</p>
        <button className="btn gold" onClick={share}><Icon name={copied ? 'check' : 'share'} />{copied ? 'Link copied' : 'Invite friends'}</button>
      </section>
      <ul className="seatlist">
        {seats.map((s) => (
          <li key={s.id}>
            <Face name={s.name} />
            <b>
              {plainName(s.name)}{s.id === props.me ? ' (you)' : ''}
              {met[s.id] && <small className="rival">You caught them {met[s.id].caught}× · they caught you {met[s.id].caughtBy}×</small>}
            </b>
            {s.id === props.hostId && <small className="tag">host</small>}
            {isHost && <button className="chip" aria-label={`Rename ${plainName(s.name)}`} onClick={() => props.onRename(s.id)}>Rename</button>}
            <i className={props.online[s.id] ? 'dot on' : 'dot'} />
          </li>
        ))}
        {seats.length < limit && <li className="empty"><span className="ring" /><b className="muted">Waiting for players…</b></li>}
      </ul>
      <p className="muted centre">{seats.length} of {limit} seats taken</p>
      {!seats.some((s) => s.id === props.me) && props.seats.length > limit && <p className="error centre">This room is full.</p>}
      <HouseRules rules={props.rules} players={seats.length} onChange={isHost ? props.onRules : undefined} />
      {isHost ? (
        <>
          <div className="seg">
            <button className={!props.knockout && props.format === 'match' ? 'on' : ''} onClick={() => props.onFormat('match')}>Match</button>
            <button className={!props.knockout && props.format === 'single' ? 'on' : ''} onClick={() => props.onFormat('single')}>Single round</button>
            <button className={props.knockout ? 'on' : ''} onClick={() => props.onFormat('knockout')}>Knockout</button>
          </div>
          {props.knockout && <p className="muted centre">A match at a time. Last place drops out until one champion is left. Best with 3 or more.</p>}
          <Stake value={props.stake} onChange={props.onStake} />
          {(props.knockout || props.format === 'match') && <MatchTotal value={props.limit} onChange={props.onLimit} />}
          <TurnTimer value={props.turn} onChange={props.onTurn} />
          <div className="sticky">
            <button className="btn gold big" disabled={props.seats.length < MIN_PLAYERS} onClick={props.onStart}>
              {props.seats.length < MIN_PLAYERS ? 'Waiting for players…' : 'Start game'}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="centre">{props.knockout ? `Knockout night, matches to ${props.limit}` : props.format === 'match' ? `Match to ${props.limit}` : 'Single round'} · {props.turn}s turns</p>
          {props.stake && <p className="stake-line">Last place: {props.stake}</p>}
          <p className="centre muted">Waiting for the host to start…</p>
        </>
      )}
    </main>
  );
}
