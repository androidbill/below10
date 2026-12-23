import { useEffect, useState } from 'react';
import { total } from '../game/cards';
import { PENALTY } from '../game/engine';
import type { PublicState } from '../net/room';
import { CardView } from './CardView';
import { calm } from './motion';

const SPLASH_MS = 1300;
const HAND_MS = 750;

export function Results({ game, me, isHost, onNext, onRematch }: {
  game: PublicState; me: string; isHost: boolean; onNext: () => void; onRematch: () => void;
}) {
  const result = game.result!;
  const name = (id: string) => (id === me ? 'You' : game.players.find((p) => p.id === id)?.name ?? '?');
  const winners = (ids: string[]) => `${ids.map(name).join(' and ')} ${ids.length > 1 || ids[0] === me ? 'win' : 'wins'}`;
  const over = game.status === 'matchOver';

  // Hands turn over one at a time, the declarer's first.
  const order = game.players.map((p) => p.id).filter((id) => result.hands[id]);
  order.sort((a, b) => Number(b === result.declarer) - Number(a === result.declarer));
  // -1 is the splash, then the number of hands showing.
  const [shown, setShown] = useState(() => (calm() ? order.length : -1));
  const done = shown >= order.length;
  useEffect(() => {
    if (done) return;
    const id = setTimeout(() => setShown((n) => n + 1), shown < 0 ? SPLASH_MS : HAND_MS);
    return () => clearTimeout(id);
  }, [shown, done]);

  const declared = result.declarer === null ? 0 : total(result.hands[result.declarer]);
  const tag = (id: string) => {
    if (id === result.declarer) return 'Declared';
    if (result.declarer === null) return '';
    const sum = total(result.hands[id]);
    return sum < declared ? 'Lower!' : sum === declared ? 'Matched!' : 'Over';
  };

  return (
    <section className="results">
      {shown < 0 && (
        <button className="splash" onClick={() => setShown(0)}>
          <b>{result.declarer === null ? "Time's up!" : 'Declare!'}</b>
          <span>{result.declarer === null ? 'No turns left.' : `${name(result.declarer)} declared at ${declared}.`}</span>
        </button>
      )}
      {done && result.winners.includes(me) && !calm() && (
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
                  <em>{open ? `= ${total(cards)}` : '= ?'}</em>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!done ? (
        <button className="quiet" onClick={() => setShown(order.length)}>Skip</button>
      ) : isHost ? (
        <button className="primary" onClick={over ? onRematch : onNext}>{over ? 'Play again' : 'Next round'}</button>
      ) : (
        <p className="center">Waiting for the host…</p>
      )}
    </section>
  );
}
