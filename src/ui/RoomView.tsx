import { useEffect, useState } from 'react';
import { MAX_PLAYERS, MIN_PLAYERS } from '../game/engine';
import type { Backend } from '../net/backend';
import { paths } from '../net/room';
import { Menu } from './Menu';
import { Results } from './Results';
import { Table } from './Table';
import { useRoom } from './useRoom';

export function RoomView({ backend, code, onExit }: { backend: Backend; code: string; onExit: () => void }) {
  const { hostId, isHost, meta, seats, online, game, hand, host } = useRoom(backend, code);
  const me = backend.uid;

  const leave = () => {
    const question = meta?.bots ? 'End this game?' : isHost ? 'You are the host. Leaving ends this game for everyone. Leave?' : 'Leave this game?';
    if (!confirm(question)) return;
    if (meta?.status === 'lobby') void backend.set(`${paths(code).players}/${me}`, null);
    onExit();
  };

  const hostAway = hostId !== null && !isHost && !online[hostId];

  return (
    <main className="room">
      <Menu onLeave={leave} />
      {hostAway && <p className="banner" role="status">The host is away. The game is paused.</p>}
      {!meta ? (
        <p className="center">Connecting…</p>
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
          seated={seats.some((s) => s.id === me)}
          onFormat={(f) => host.current?.setFormat(f)}
          onStart={() => host.current?.start()}
        />
      ) : game.status === 'playing' ? (
        <Table backend={backend} code={code} game={game} hand={hand} online={online} />
      ) : (
        <Results key={game.version} game={game} me={me} isHost={isHost} onNext={() => host.current?.nextRound()} onRematch={() => host.current?.rematch()} />
      )}
    </main>
  );
}

function Lobby(props: {
  code: string;
  seats: { id: string; name: string }[];
  online: Record<string, string>;
  me: string;
  hostId: string | null;
  format: 'match' | 'single';
  seated: boolean;
  onFormat: (f: 'match' | 'single') => void;
  onStart: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}${location.pathname}?room=${props.code}`;
  const isHost = props.me === props.hostId;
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
        {props.seats.map((s) => (
          <li key={s.id}>
            <i className={props.online[s.id] ? 'dot on' : 'dot'} />
            {s.name}{s.id === props.me ? ' (you)' : ''}{s.id === props.hostId ? <b>host</b> : null}
          </li>
        ))}
      </ul>
      <p className="small">{props.seats.length} of {MAX_PLAYERS} players</p>
      {!props.seated && <p className="error">This room is full.</p>}
      {isHost ? (
        <>
          <div className="toggle">
            <button className={props.format === 'match' ? 'selected' : ''} onClick={() => props.onFormat('match')}>Match to 50</button>
            <button className={props.format === 'single' ? 'selected' : ''} onClick={() => props.onFormat('single')}>Single round</button>
          </div>
          <button className="primary" disabled={props.seats.length < MIN_PLAYERS} onClick={props.onStart}>
            {props.seats.length < MIN_PLAYERS ? 'Waiting for players…' : 'Start game'}
          </button>
        </>
      ) : (
        <p className="center">Waiting for the host to start…</p>
      )}
    </section>
  );
}
