import { useEffect, useState } from 'react';
import { type Card, rankOf, total } from '../game/cards';
import { type Action, DECLARE_MAX, MAX_PLAYERS, MIN_PLAYERS } from '../game/engine';
import type { Backend } from '../net/backend';
import { type PublicState, paths } from '../net/room';
import { CardView } from './CardView';
import { Menu } from './Menu';
import { useRoom } from './useRoom';

export function RoomView({ backend, code, onExit }: { backend: Backend; code: string; onExit: () => void }) {
  const { hostId, isHost, meta, seats, online, game, hand, host } = useRoom(backend, code);
  const me = backend.uid;

  const leave = () => {
    const question = isHost ? 'You are the host. Leaving ends this game for everyone. Leave?' : 'Leave this game?';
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
        <Results game={game} me={me} isHost={isHost} onNext={() => host.current?.nextRound()} onRematch={() => host.current?.rematch()} />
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

function useSecondsLeft(backend: Backend, deadline: number) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, []);
  return Math.max(0, Math.ceil((deadline - backend.now()) / 1000));
}

function Table({ backend, code, game, hand, online }: {
  backend: Backend;
  code: string;
  game: PublicState;
  hand: { cards: Card[]; drawnFromPile: Card | null } | null;
  online: Record<string, string>;
}) {
  const me = backend.uid;
  const [picked, setPicked] = useState<Card[]>([]);
  const [sent, setSent] = useState(-1);
  const seconds = useSecondsLeft(backend, game.deadline);
  const cards = [...(hand?.cards ?? [])].sort((a, b) => rankOf(a) - rankOf(b) || a - b);
  const selection = picked.filter((c) => cards.includes(c));
  const myTurn = game.turnId === me;
  const waiting = sent === game.version;
  const canDraw = myTurn && !waiting && game.phase === 'draw';
  const canThrow = myTurn && !waiting && game.phase === 'throw';
  const sum = total(cards);
  const justTook = selection.length === 1 && selection[0] === hand?.drawnFromPile;

  const send = (action: Action) => {
    setSent(game.version);
    void backend.set(`${paths(code).actions}/${me}`, JSON.stringify({ v: game.version, nonce: Date.now(), action }));
  };
  const toggle = (card: Card) => {
    if (selection.includes(card)) setPicked(selection.filter((c) => c !== card));
    // The newest pick goes last, so it lands on top of the pile.
    else setPicked(selection.every((c) => rankOf(c) === rankOf(card)) ? [...selection, card] : [card]);
  };

  const turnName = game.players.find((p) => p.id === game.turnId)?.name;
  const hint = !myTurn
    ? `${turnName} is playing…`
    : canDraw
      ? 'Your turn: take from the deck or the pile.'
      : canThrow
        ? justTook ? "You can't throw back the card you just took." : 'Pick a card, or a set of one rank, to throw.'
        : 'Sending…';

  return (
    <section className="table">
      <header>
        <b>Round {game.roundNo}</b>
        <span>Turn {game.turnNo} of 12</span>
        <span className={seconds <= 5 ? 'timer low' : 'timer'}>{seconds}s</span>
      </header>
      <ul className="others">
        {game.players.filter((p) => p.id !== me).map((p) => (
          <li key={p.id} className={`${p.id === game.turnId ? 'turn' : ''}${p.eliminated ? ' out' : ''}`}>
            <b><i className={online[p.id] ? 'dot on' : 'dot'} />{p.name}</b>
            <span>{p.eliminated ? 'Out' : `${p.cards} cards`}</span>
            <span className="small">{p.score} pts</span>
          </li>
        ))}
      </ul>
      <div className="piles">
        <button className="card back" disabled={!canDraw} onClick={() => send({ type: 'draw', from: 'deck' })} aria-label="Draw from the deck">
          <span>{game.deckCount}</span>
        </button>
        <div className="pile">
          <CardView card={game.pileTop} onClick={canDraw ? () => send({ type: 'draw', from: 'pile' }) : undefined} />
        </div>
      </div>
      <p className="hint" role="status">{hint}</p>
      <div className="hand" style={{ gridTemplateColumns: cards.length > 1 ? `repeat(${cards.length - 1}, minmax(0, 50px)) 66px` : '66px' }}>
        {cards.map((c) => (
          <CardView key={c} card={c} selected={selection.includes(c)} onClick={() => toggle(c)} />
        ))}
      </div>
      {hand && !cards.length && <p className="center">{game.players.find((p) => p.id === me)?.eliminated ? "You're out. Watching the rest." : 'No cards left.'}</p>}
      <footer>
        <div className="total"><b>{sum}</b><span>total</span></div>
        {canThrow ? (
          <button className="primary" disabled={!selection.length || justTook} onClick={() => { send({ type: 'throw', cards: selection }); setPicked([]); }}>
            Throw {selection.length || ''}
          </button>
        ) : (
          <button className="primary" disabled={!canDraw || sum > DECLARE_MAX || !cards.length} onClick={() => send({ type: 'declare' })}>Declare</button>
        )}
      </footer>
    </section>
  );
}

function Results({ game, me, isHost, onNext, onRematch }: {
  game: PublicState; me: string; isHost: boolean; onNext: () => void; onRematch: () => void;
}) {
  const result = game.result!;
  const name = (id: string) => (id === me ? 'You' : game.players.find((p) => p.id === id)?.name ?? '?');
  const winners = (ids: string[]) => `${ids.map(name).join(' and ')} ${ids.length > 1 || ids[0] === me ? 'win' : 'wins'}`;
  const over = game.status === 'matchOver';
  return (
    <section className="results">
      <h2>{over ? `${winners(game.winners)} the game!` : `${winners(result.winners)} the round`}</h2>
      <p>
        {result.declarer === null
          ? 'Nobody declared, so the lowest hand wins.'
          : result.declarerBeaten
            ? `${name(result.declarer)} declared and got caught: +20.`
            : `${name(result.declarer)} declared and ${result.declarer === me ? 'were' : 'was'} lowest.`}
      </p>
      <ul>
        {game.players.map((p) => (
          <li key={p.id} className={p.eliminated ? 'out' : ''}>
            <div className="row">
              <b>{name(p.id)}</b>
              <span>{result.added[p.id] === undefined ? '' : `+${result.added[p.id]}`}</span>
              <span>{p.score} pts{p.eliminated ? ' · out' : ''}</span>
            </div>
            <div className="mini">
              {(result.hands[p.id] ?? []).map((c) => <CardView key={c} card={c} />)}
              {result.hands[p.id] && <em>= {total(result.hands[p.id])}</em>}
            </div>
          </li>
        ))}
      </ul>
      {isHost ? (
        <button className="primary" onClick={over ? onRematch : onNext}>{over ? 'Play again' : 'Next round'}</button>
      ) : (
        <p className="center">Waiting for the host…</p>
      )}
    </section>
  );
}
