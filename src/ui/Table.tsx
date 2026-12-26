import { type ReactNode, useEffect, useRef, useState } from 'react';
import { type Card, label, rankOf, total } from '../game/cards';
import { type Action, DECLARE_MAX, TURNS_EACH } from '../game/engine';
import { isThrow, joins } from '../game/rules';
import type { Backend } from '../net/backend';
import { type HandState, type PublicState, paths } from '../net/room';
import { CardView } from './CardView';
import { Burst, useMoment } from './effects';
import { buzz, play } from './sounds';
import { calm, flyGhost, useCardMotion } from './motion';
import { cardsInWords, moveInWords } from './words';

function Timer({ backend, deadline, mine }: { backend: Backend; deadline: number; mine: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, []);
  const seconds = Math.max(0, Math.ceil((deadline - backend.now()) / 1000));
  useEffect(() => {
    if (mine && seconds > 0 && seconds <= 5) { play('tick'); buzz(40); }
  }, [seconds, mine]);
  return <span className={seconds <= 5 ? 'timer low' : 'timer'}>{seconds}s</span>;
}

const Dots = () => <span className="dots" aria-hidden="true"><i /><i /><i /></span>;

export function Table({ backend, code, game, hand, online, reactions }: {
  reactions: ReactNode;
  backend: Backend;
  code: string;
  game: PublicState;
  hand: HandState | null;
  online: Record<string, string>;
}) {
  const me = backend.uid;
  const [picked, setPicked] = useState<Card[]>([]);
  const [sent, setSent] = useState(-1);
  const root = useRef<HTMLElement>(null);
  const cards = [...(hand?.cards ?? [])].sort((a, b) => rankOf(a) - rankOf(b) || a - b);
  const selection = picked.filter((c) => cards.includes(c));
  const myTurn = game.turnId === me;
  const waiting = sent === game.version;
  const canDraw = myTurn && !waiting && game.phase === 'draw';
  const canThrow = myTurn && !waiting && game.phase === 'throw';
  const sum = total(cards);
  const justTook = selection.length === 1 && selection[0] === hand?.drawnFromPile;
  const canDeclare = canDraw && !game.declarer && cards.length > 0 && sum <= DECLARE_MAX;

  // With the last chance rule, the declare is called out while play carries on.
  const declarer = game.players.find((p) => p.id === game.declarer);
  const [called, setCalled] = useState(false);
  useEffect(() => {
    if (!game.declarer) return setCalled(false);
    setCalled(true);
    play('declare');
    const id = setTimeout(() => setCalled(false), 2200);
    return () => clearTimeout(id);
  }, [game.declarer]);
  const legal = isThrow(selection, game.rules);

  // The pile shows the latest throw as a small fan, down to whatever is on top now.
  const top = game.lastThrow.indexOf(game.pileTop);
  // It is briefly empty when someone has taken its only card and not yet thrown.
  const pile = top >= 0 ? game.lastThrow.slice(0, top + 1) : game.pileTop == null ? [] : [game.pileTop];

  // A new round: the deck shuffles and cards go round the table one at a time.
  const fresh = !game.lastMover && game.turnNo === 1 && !game.declarer;
  const [dealing] = useState(fresh);
  useEffect(() => {
    if (!dealing || calm()) return;
    const table = root.current;
    const deck = table?.querySelector('[data-origin="deck"]') ?? null;
    deck?.animate(
      [0, -9, 8, -7, 6, -4, 0].map((deg) => ({ rotate: `${deg}deg`, translate: `${deg}px 0` })),
      { duration: 600 },
    );
    const seats = [...(table?.querySelectorAll('[data-origin^="seat-"]:not(.out)') ?? [])];
    for (let card = 0; card < 7; card++) {
      seats.forEach((seat, i) => flyGhost(deck, seat, deck, 620 + card * 130 + ((i + 1) * 130) / (seats.length + 1)));
    }
  }, [dealing]);

  // Pairs, sets and runs get called out, and the pile takes the hit.
  const thrown = game.lastThrow;
  const combo = thrown.length > 1 ? thrown.join() : null;
  const bursting = useMoment(combo, 1200);
  const word = thrown.some((c) => rankOf(c) !== rankOf(thrown[0])) ? 'RUN!' : thrown.length === 2 ? 'PAIR!' : thrown.length === 3 ? 'TRIPLE!' : `${thrown.length} OF A KIND!`;

  // Close to the match total is worth a warning glow.
  const danger = (score: number) => game.format === 'match' && score >= game.limit * 0.8;
  const mine = game.players.find((p) => p.id === me);

  useCardMotion(root, (el) => {
    if (el.closest('.hand')) return 'deck';
    return game.lastMover && game.lastMover !== me ? `seat-${game.lastMover}` : null;
  }, dealing && fresh);

  // Another player's new card goes into a hand we can't see, so show it travelling there.
  const flown = useRef(game.version);
  useEffect(() => {
    if (flown.current === game.version) return;
    flown.current = game.version;
    const move = game.moves[game.turnId];
    if (game.turnId === me || game.phase !== 'throw' || !move) return;
    const find = (name: string) => root.current?.querySelector(`[data-origin="${name}"]`) ?? null;
    flyGhost(find(move.took === null ? 'deck' : 'pile'), find(`seat-${game.turnId}`), find('deck'));
  }, [game, me]);

  const send = (action: Action) => {
    setSent(game.version);
    void backend.set(`${paths(code).actions}/${me}`, JSON.stringify({ v: game.version, nonce: Date.now(), action }));
  };
  const toggle = (card: Card) => {
    if (selection.includes(card)) setPicked(selection.filter((c) => c !== card));
    // The newest pick goes last, so it lands on top of the pile.
    else setPicked(joins(selection, card, cards, game.rules) ? [...selection, card] : [card]);
  };

  const turnName = game.players.find((p) => p.id === game.turnId)?.name;
  let hint;
  if (declarer && myTurn && !waiting) hint = `${declarer.name} declared. This is your last turn.`;
  else if (declarer && declarer.id === me) hint = <>You declared. Last turns<Dots /></>;
  else if (!myTurn) hint = <>{turnName} is thinking<Dots /></>;
  else if (canDeclare) hint = 'Declare now, or draw to try for lower.';
  else if (canDraw) hint = 'Your turn. Take from the deck or the pile.';
  else if (!canThrow) hint = <>Sending<Dots /></>;
  else if (justTook) hint = "You can't throw back the card you just took.";
  else if (selection.length && !legal) hint = 'A run needs 3 or more in a row.';
  else if (selection.length) hint = game.rules.runs ? 'Same rank, or a run in one suit, can go together.' : 'Same-rank cards can go together.';
  else if (hand?.drawn != null) hint = `You ${hand.drawnFromPile === null ? 'drew' : 'took'} ${label(hand.drawn)}. Now throw a card.`;
  else hint = 'Pick a card to throw.';

  let button;
  if (canThrow) {
    button = (
      <button className="primary" disabled={!legal || justTook} onClick={() => { send({ type: 'throw', cards: selection }); setPicked([]); }}>
        {legal ? `Throw ${cardsInWords(selection)}` : selection.length ? 'Pick the rest of the run' : 'Pick a card to throw'}
      </button>
    );
  } else if (canDeclare) {
    button = <button className="primary glow" onClick={() => send({ type: 'declare' })}>Declare at {sum}</button>;
  } else {
    button = <button className="primary" disabled>{!myTurn ? `${turnName}'s turn` : canDraw ? 'Draw a card' : 'Sending'}</button>;
  }

  return (
    <section className={`table${bursting && thrown.length > 2 ? ' shake' : ''}`} ref={root}>
      {bursting && <Burst text={word} />}
      {called && declarer && (
        <button className="splash" onClick={() => setCalled(false)}>
          <b>{declarer.name} {declarer.name.endsWith('You') ? 'Declare' : 'Declares'}!</b>
          <span>{declarer.id === me ? 'Everyone else gets one more turn.' : 'One more turn for everyone else.'}</span>
        </button>
      )}
      <header>
        <b>Round {game.roundNo}</b>
        {game.format === 'match' && <span>to {game.limit}</span>}
        <span>Turn {game.turnNo} of {TURNS_EACH}</span>
        {game.deadline > 0 && <Timer backend={backend} deadline={game.deadline} mine={myTurn} />}
      </header>
      <div className="felt">
      <ul className={`others${game.players.length > 3 ? ' arc' : ''}`}>
        {game.players.filter((p) => p.id !== me).map((p) => {
          const move = game.moves[p.id];
          // Names arrive with the avatar in front: "🦊 Ada".
          const [face, ...rest] = p.name.split(' ');
          const plain = rest.join(' ');
          return (
            <li key={p.id} data-origin={`seat-${p.id}`} className={`${p.id === game.turnId ? 'turn' : ''}${p.eliminated ? ' out' : ''}${!p.eliminated && danger(p.score) ? ' danger' : ''}`}>
              {p.eliminated && <strong className="stamp">OUT</strong>}
              <span className="face" aria-hidden="true">{plain ? face : p.name.charAt(0)}</span>
              <b><i className={online[p.id] ? 'dot on' : 'dot'} />{plain || p.name}</b>
              <span>{p.id === game.declarer ? <b>Declared!</b> : p.eliminated ? 'Out' : <><em key={p.cards} className="bump">{p.cards}</em> cards</>}</span>
              <span className="small">{p.score} pts</span>
              <span className="last" key={move ? moveInWords(move) : 'none'}>
                {move ? moveInWords(move) : p.id === game.turnId ? <>Thinking<Dots /></> : p.eliminated ? '' : 'Waiting'}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="piles">
        <button data-origin="deck" className={`card back${canDraw ? ' nudge' : ''}`} disabled={!canDraw} onClick={() => send({ type: 'draw', from: 'deck' })} aria-label="Draw from the deck">
          <span>{game.deckCount}</span>
        </button>
        <div data-origin="pile" key={combo ?? 'single'} className={`pile${canDraw ? ' nudge' : ''}${combo ? ' slam' : ''}`}>
          {!pile.length && <span className="card empty" aria-label="The pile is empty" />}
          {pile.map((c, i) => (
            <CardView key={c} card={c} onClick={canDraw && i === pile.length - 1 ? () => send({ type: 'draw', from: 'pile' }) : undefined} />
          ))}
        </div>
      </div>
      <p className="hint" role="status">{hint}</p>
      </div>
      <div className="me-row">
        <span className={mine && !mine.eliminated && danger(mine.score) ? 'danger' : ''}>Your points <b>{mine?.score ?? 0}</b></span>
        {reactions}
      </div>
      <div className="hand" style={{ gridTemplateColumns: cards.length > 1 ? `repeat(${cards.length - 1}, minmax(0, 50px)) 66px` : '66px' }}>
        {cards.map((c) => (
          <CardView key={c} card={c} selected={selection.includes(c)} fresh={canThrow && c === hand?.drawn} onClick={() => toggle(c)} />
        ))}
      </div>
      {hand && !cards.length && <p className="center">{game.players.find((p) => p.id === me)?.eliminated ? "You're out. Watching the rest." : 'No cards left.'}</p>}
      <footer>
        <div className="total"><b key={sum} className="bump">{sum}</b><span>total</span></div>
        {button}
      </footer>
    </section>
  );
}
