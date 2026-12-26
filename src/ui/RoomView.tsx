import { useEffect, useState } from 'react';
import { MIN_PLAYERS, SCORE_LIMIT } from '../game/engine';
import { CLASSIC, type Rules, maxPlayers } from '../game/rules';
import type { Backend } from '../net/backend';
import { TURN_SECONDS, paths, voteAgain } from '../net/room';
import { HouseRules, saveRules } from './HouseRules';
import { MatchTotal, saveLimit } from './MatchTotal';
import { Menu } from './Menu';
import { Results } from './Results';
import { TurnTimer, saveTurn } from './TurnTimer';
import { Table } from './Table';
import { useReactions } from './Reactions';
import { useGameSounds } from './useGameSounds';
import { useRoom } from './useRoom';

export function RoomView({ backend, code, onExit }: { backend: Backend; code: string; onExit: () => void }) {
  const { hostId, isHost, meta, seats, online, game, hand, host } = useRoom(backend, code);
  const me = backend.uid;
  useGameSounds(game, me);
  const reactions = useReactions(backend, code, online, seats);

  /** Back to the main menu. A host leaving ends the game for everyone. */
  const exit = () => {
    if (!meta?.bots) {
      if (isHost && meta) void backend.set(paths(code).meta, JSON.stringify({ ...meta, status: 'ended' }));
      // Giving up the seat stops the others waiting for this player.
      else if (meta?.status === 'lobby' || game?.status === 'matchOver') void backend.set(`${paths(code).players}/${me}`, null);
    }
    onExit();
  };

  const leave = () => {
    const question = meta?.bots ? 'End this game?' : isHost ? 'You are the host. Leaving ends this game for everyone. Leave?' : 'Leave this game?';
    if (confirm(question)) exit();
  };

  const hostAway = hostId !== null && !isHost && !online[hostId] && meta?.status !== 'ended';

  return (
    <main className="room">
      <Menu onLeave={leave} />
      {hostAway && <p className="banner" role="status">The host is away. The game is paused.</p>}
      {!meta ? (
        <p className="center">Connecting…</p>
      ) : meta.status === 'ended' && !isHost ? (
        <Over text="The host ended the game." onMenu={onExit} />
      ) : game?.status === 'playing' && !game.players.some((p) => p.id === me) ? (
        <Over text="A new game started without you." onMenu={exit} />
      ) : meta.bots && !game ? (
        <p className="center">Dealing…</p>
      ) : meta.status === 'lobby' || !game ? (
        <Lobby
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
          onFormat={(f) => host.current?.setFormat(f)}
          onStart={() => host.current?.start()}
        />
      ) : game.status === 'playing' ? (
        <Table backend={backend} code={code} game={game} hand={hand} online={online} reactions={reactions.bar} />
      ) : (
        <Results key={game.version} game={game} me={me} isHost={isHost}
          solo={!!meta.bots}
          level={meta.bots}
          seats={seats}
          online={online}
          onNext={() => host.current?.nextRound()}
          onVote={() => void voteAgain(backend, code, game.version)}
          onRematch={() => host.current?.rematch()}
          onMenu={exit}
          reactions={reactions.bar}
        />
      )}
      {reactions.layer}
    </main>
  );
}

function Over({ text, onMenu }: { text: string; onMenu: () => void }) {
  return (
    <section className="lobby">
      <p>{text}</p>
      <button className="primary" onClick={onMenu}>Main menu</button>
    </section>
  );
}

function Lobby(props: {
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
  onFormat: (f: 'match' | 'single') => void;
  onStart: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}${location.pathname}?room=${props.code}`;
  const isHost = props.me === props.hostId;
  const limit = maxPlayers(props.rules);
  const seats = props.seats.slice(0, limit);
  const share = async () => {
    if (navigator.share) return void navigator.share({ title: 'Below 10', url: link }).catch(() => {});
    await navigator.clipboard.writeText(link);
    setCopied(true);
  };
  return (
    <section className="lobby">
      <p className="small">Room code</p>
      <p className="code">{props.code}</p>
      <button onClick={share}>{copied ? 'Link copied' : 'Share invite link'}</button>
      <ul>
        {seats.map((s) => (
          <li key={s.id}>
            <i className={props.online[s.id] ? 'dot on' : 'dot'} />
            {s.name}{s.id === props.me ? ' (you)' : ''}{s.id === props.hostId ? <b>host</b> : null}
          </li>
        ))}
      </ul>
      <p className="small">{seats.length} of {limit} players</p>
      {!seats.some((s) => s.id === props.me) && props.seats.length > limit && <p className="error">This room is full.</p>}
      <HouseRules rules={props.rules} players={seats.length} onChange={isHost ? props.onRules : undefined} />
      {isHost ? (
        <>
          <div className="toggle">
            <button className={props.format === 'match' ? 'selected' : ''} onClick={() => props.onFormat('match')}>Match</button>
            <button className={props.format === 'single' ? 'selected' : ''} onClick={() => props.onFormat('single')}>Single round</button>
          </div>
          {props.format === 'match' && <MatchTotal value={props.limit} onChange={props.onLimit} />}
          <TurnTimer value={props.turn} onChange={props.onTurn} />
          <button className="primary" disabled={props.seats.length < MIN_PLAYERS} onClick={props.onStart}>
            {props.seats.length < MIN_PLAYERS ? 'Waiting for players…' : 'Start game'}
          </button>
        </>
      ) : (
        <>
          <p className="center">{props.format === 'match' ? `Match to ${props.limit}` : 'Single round'} · {props.turn}s turns</p>
          <p className="center">Waiting for the host to start…</p>
        </>
      )}
    </section>
  );
}
