import { type ReactNode, useEffect, useRef, useState } from 'react';
import { total } from '../game/cards';
import { PENALTY, ZERO_BONUS } from '../game/engine';
import { awards } from '../game/tally';
import { shareResult } from './shareCard';
import { ACHIEVEMENTS, recordGame } from './stats';
import { type PublicState, type Seat, rematchVotes } from '../net/room';
import { CardView } from './CardView';
import { calm } from './motion';
import { Burst, CountUp, useMoment } from './effects';
import { buzz, play } from './sounds';

const SPLASH_MS = 1300;
/** Long enough to read the name and hear the flute out. */
const DECLARE_MS = 2200;
const HAND_MS = 750;
const SHOUT_MS = 2000;

export function Results({ game, me, isHost, level, solo, seats, online, onNext, onVote, onRematch, onMenu, reactions }: {
  reactions: ReactNode;
  game: PublicState;
  me: string;
  isHost: boolean;
  solo: boolean;
  level?: 'easy' | 'medium' | 'hard';
  seats: (Seat & { id: string })[];
  online: Record<string, string>;
  onNext: () => void;
  onVote: () => void;
  onRematch: () => void;
  onMenu: () => void;
}) {
  const result = game.result!;
  const name = (id: string) => (id === me ? 'You' : game.players.find((p) => p.id === id)?.name ?? '?');
  const winners = (ids: string[]) => `${ids.map(name).join(' and ')} ${ids.length > 1 || ids[0] === me ? 'win' : 'wins'}`;
  const over = game.status === 'matchOver';

  // Hands turn over one at a time, the declarer's first.
  const order = game.players.map((p) => p.id).filter((id) => result.hands[id]);
  order.sort((a, b) => Number(b === result.declarer) - Number(a === result.declarer));
  // -1 is the splash, then the number of hands showing.
  const [shown, setShown] = useState(() => (calm() && result.declarer === null ? order.length : -1));
  // With the last chance rule the declare was already called out at the table.
  const announced = result.declarer !== null && game.rules.lastTurn;
  const declarer = game.players.find((p) => p.id === result.declarer)?.name ?? '?';
  const done = shown >= order.length;
  useEffect(() => {
    if (done) return;
    const wait = shown >= 0 ? HAND_MS : result.declarer === null || announced ? SPLASH_MS : DECLARE_MS;
    const id = setTimeout(() => setShown((n) => (calm() ? order.length : n + 1)), wait);
    return () => clearTimeout(id);
  }, [shown, done, order.length, result.declarer, announced]);

  const heard = useRef({ declare: false, end: false });
  useEffect(() => {
    if (result.declarer !== null && !announced && !heard.current.declare) {
      heard.current.declare = true;
      play('declare');
    }
    if (done && !heard.current.end) {
      heard.current.end = true;
      if (result.declarerBeaten) {
        play('caught');
        buzz([200, 100, 400]);
      } else if (!over) play('roundOver', calm() ? 0.7 : 0);
    }
  }, [done, over, result.declarer, result.declarerBeaten, announced]);

  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [shareNote, setShareNote] = useState('');
  const share = async () => {
    const outcome = await shareResult({
      winners: champions,
      players: [...game.players]
        .sort((a, b) => Number(game.winners.includes(b.id)) - Number(game.winners.includes(a.id)) || a.score - b.score)
        .map((p) => ({ name: p.name, score: p.score, won: game.winners.includes(p.id) })),
      awards: awards(game.players, game.tally),
    });
    setShareNote(outcome === 'saved' ? 'Picture saved' : outcome === 'failed' ? "Couldn't make the picture" : '');
  };
  useEffect(() => {
    if (!over) return;
    // Version and deal numbers together mark out one game on this device.
    const fresh = recordGame(`${game.players.map((p) => `${p.id}-${p.score}`).join()}:${game.version}`, {
      won: game.winners.includes(me),
      tally: game.tally[me],
      level: solo ? level : undefined,
      others: game.players.filter((p) => p.id !== me).map((p) => ({ name: p.name, won: game.winners.includes(p.id) })),
    });
    if (fresh.length) setUnlocked(fresh);
  }, [over, game.version]);
  const played = Object.values(game.wins).reduce((a, b) => a + b, 0);

  // Caught first, then anyone knocked out, then the winner.
  const caught = useMoment(done && result.declarerBeaten ? 'caught' : null, 2300);
  const fallen = game.players.filter((p) => p.eliminated && result.hands[p.id]).map((p) => p.name);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!done) return;
    const wait = result.declarerBeaten ? 2300 : 0;
    const ids = [
      setTimeout(() => { if (fallen.length && game.format === 'match') play('out'); }, wait),
      setTimeout(() => setReady(true), wait + (fallen.length && game.format === 'match' ? 1600 : 0)),
    ];
    return () => ids.forEach(clearTimeout);
  }, [done]);
  const knockedOut = useMoment(done && !result.declarerBeaten && fallen.length && game.format === 'match' ? 'out' : null, 1600);
  const knockedAfter = useMoment(done && result.declarerBeaten && fallen.length && game.format === 'match' && !caught ? 'out' : null, 1600);

  // The winner's name fills the screen for a moment once the hands are shown.
  const [shouted, setShouted] = useState(false);
  const shouting = over && ready && !shouted && game.winners.length > 0;
  useEffect(() => {
    if (!shouting) return;
    play('win');
    buzz([80, 60, 80, 60, 300]);
    const id = setTimeout(() => setShouted(true), SHOUT_MS);
    return () => clearTimeout(id);
  }, [shouting]);
  const champions = game.winners.map((id) => game.players.find((p) => p.id === id)?.name ?? '?').join(' and ');

  const declared = result.declarer === null ? 0 : total(result.hands[result.declarer]);
  const tag = (id: string) => {
    if (id === result.declarer) return 'Declared';
    if (result.declarer === null) return '';
    const sum = total(result.hands[id]);
    return sum < declared ? 'Lower!' : sum === declared ? 'Matched!' : 'Over';
  };

  return (
    <section className={`results${caught ? ' shake' : ''}`}>
      {caught && <Burst kind="caught" text="CAUGHT!" note={`${declarer} got caught out: +${PENALTY}`} />}
      {(knockedOut || knockedAfter) && <Burst kind="out" text="OUT!" note={`${fallen.join(' and ')} went over ${game.limit}`} />}
      {shown < 0 && (
        <button className="splash" onClick={() => setShown(0)}>
          <b>{result.declarer === null ? "Time's up!" : announced ? 'Hands up!' : `${declarer} ${declarer.endsWith('You') ? 'Declare' : 'Declares'}!`}</b>
          <span>{result.declarer === null ? 'No turns left.' : announced ? `${declarer} declared, at ${declared}.` : `Declared at ${declared}.`}</span>
        </button>
      )}
      {shouting && (
        <div className="shout" role="alert">
          <b>{champions}</b>
          <span>{game.winners.length > 1 ? 'Win !' : 'Wins !'}</span>
        </div>
      )}
      {done && (over || result.winners.includes(me)) && !calm() && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 90}ms`, animationDuration: `${1600 + (i % 5) * 220}ms` }} />
          ))}
        </div>
      )}
      <h2 role="status">{!done ? 'Who went lowest?' : over ? `${winners(game.winners)} the game!` : `${winners(result.winners)} the round`}</h2>
      <p>
        {!done
          ? 'Turning over the hands…'
          : result.declarer === null
            ? 'Nobody declared, so the lowest hand wins.'
            : game.rules.zeroBonus && !result.declarerBeaten && declared === 0
              ? `${name(result.declarer)} declared at 0: everyone else gets +${ZERO_BONUS}.`
              : result.declarerBeaten
              ? `${name(result.declarer)} declared and got caught: +${PENALTY}.`
              : `${name(result.declarer)} declared and ${result.declarer === me ? 'were' : 'was'} lowest.`}
      </p>
      <ul>
        {[...order, ...game.players.map((p) => p.id).filter((id) => !result.hands[id])].map((id, i) => {
          const player = game.players.find((p) => p.id === id)!;
          const cards = result.hands[id];
          const open = !cards || i < shown;
          const won = done && result.winners.includes(id);
          return (
            <li key={id} className={`${won ? 'won' : ''}${!cards || (done && player.eliminated) ? ' out' : ''}`}>
              <div className="row">
                <b>
                  {name(id)}
                  {open && cards && tag(id) && <small className="tag-pill">{tag(id)}</small>}
                  {won && <small className="tag-pill win">Winner</small>}
                </b>
                <span>{done && result.added[id] !== undefined ? `+${result.added[id]}` : ''}</span>
                <span>{done ? `${player.score} pts${player.eliminated ? ' · out' : ''}` : ''}</span>
              </div>
              {cards && (
                <div className={`mini${open ? ' open' : ''}`}>
                  {cards.map((c) => (open ? <CardView key={c} card={c} /> : <span key={c} className="card back" />))}
                  <em>{open ? <>= <CountUp to={total(cards)} /></> : '= ?'}</em>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {done && over && (
        <>
          {played > 1 && (
            <p className="series">
              <b>Series</b> {[...game.players].sort((a, b) => (game.wins[b.id] ?? 0) - (game.wins[a.id] ?? 0)).map((p) => `${p.name} ${game.wins[p.id] ?? 0}`).join(' · ')}
            </p>
          )}
          <button onClick={share}>Share result</button>
          {shareNote && <p className="small center" role="status">{shareNote}</p>}
          {ACHIEVEMENTS.filter((a) => unlocked.includes(a.id)).map((a) => (
            <p key={a.id} className="unlocked" role="status"><i>{a.icon}</i> Achievement unlocked: <b>{a.title}</b></p>
          ))}
          <ul className="awards">
            {awards(game.players, game.tally).map((a) => (
              <li key={a.title}><i>{a.icon}</i><div><b>{a.title}</b><span>{a.who} · {a.note}</span></div></li>
            ))}
          </ul>
        </>
      )}
      {reactions}
      {!done ? (
        <button className="quiet" onClick={() => setShown(order.length)}>Skip</button>
      ) : over ? (
        <div className="again">
          {solo ? (
            <button className="primary" onClick={onRematch}>Play again</button>
          ) : (
            <PlayAgain me={me} isHost={isHost} votes={rematchVotes(seats, game.version)} online={online} onVote={onVote} onStart={onRematch} />
          )}
          <button onClick={onMenu}>{isHost ? 'End game · Main menu' : 'Main menu'}</button>
        </div>
      ) : isHost ? (
        <button className="primary" onClick={onNext}>Next round</button>
      ) : (
        <p className="center">Waiting for the host…</p>
      )}
    </section>
  );
}

function PlayAgain({ me, isHost, votes, online, onVote, onStart }: {
  me: string;
  isHost: boolean;
  votes: ReturnType<typeof rematchVotes<Seat & { id: string }>>;
  online: Record<string, string>;
  onVote: () => void;
  onStart: () => void;
}) {
  const { people, ready } = votes;
  const voted = ready.some((s) => s.id === me);
  if (people.length < 2) return <p className="center">Everyone else has left.</p>;
  return (
    <>
      <ul className="votes" aria-live="polite">
        {people.map((s) => {
          const yes = ready.includes(s);
          const you = s.id === me;
          return (
            <li key={s.id} className={yes ? 'yes' : ''}>
              {you ? 'You' : s.name}
              <span>{yes ? (you ? 'want to play again' : 'wants to play again') : online[s.id] ? 'not yet' : 'away'}</span>
            </li>
          );
        })}
      </ul>
      <button className="primary" disabled={voted} onClick={onVote}>
        {voted ? 'Waiting for the others' : 'Play again'} · {ready.length}/{people.length}
      </button>
      {isHost && voted && ready.length >= 2 && ready.length < people.length && (
        <button onClick={onStart}>Start now with {ready.length}</button>
      )}
    </>
  );
}
