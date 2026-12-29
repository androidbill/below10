import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { type Card, isJoker, label, rankOf, suitOf, total } from '../game/cards';
import { type Action, DECLARE_MAX, TURNS_EACH } from '../game/engine';
import { isThrow, joins } from '../game/rules';
import { PERKS, type Power } from '../game/perks';
import type { Backend } from '../net/backend';
import { type HandState, type PublicState, type Seat, TURN_MS, paths } from '../net/room';
import { Face } from './art/Avatar';
import { useBanter } from './banter';
import { CardView } from './CardView';
import { Burst, CountUp, useMoment } from './effects';
import { sparks } from './fx';
import { calm, flyBack, useCardMotion } from './motion';
import { THROWS } from './Reactions';
import { plainName } from './players';
import { buzz, play } from './sounds';
import { cardsInWords, moveInWords } from './words';

/** A ring that drains as the turn's time runs out. */
function Timer({ backend, deadline, mine }: { backend: Backend; deadline: number; mine: boolean }) {
  const [, tick] = useState(0);
  const span = useRef(Math.max(TURN_MS, deadline - backend.now()));
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, deadline - backend.now());
  const seconds = Math.ceil(left / 1000);
  useEffect(() => {
    if (mine && seconds > 0 && seconds <= 5) { play('tick'); buzz(40); }
  }, [seconds, mine]);
  return (
    <span className={`timer${seconds <= 5 ? ' low' : ''}`} style={{ '--left': Math.min(1, left / span.current) } as CSSProperties} role="timer">
      <b>{seconds}</b>
    </span>
  );
}

const Dots = () => <span className="dots" aria-hidden="true"><i /><i /><i /></span>;

const SORTS = {
  rank: (a: Card, b: Card) => rankOf(a) - rankOf(b) || a - b,
  suit: (a: Card, b: Card) => suitOf(a) - suitOf(b) || rankOf(a) - rankOf(b) || a - b,
};

export function Table({ backend, code, game, hand, online, seats, react, menu, venue, stake, onThrow, onRename }: {
  backend: Backend;
  stake?: string;
  onThrow?: (to: string, emoji: string) => void;
  onRename?: (id: string) => void;
  code: string;
  game: PublicState;
  hand: HandState | null;
  online: Record<string, string>;
  seats: (Seat & { id: string })[];
  react: ReactNode;
  menu: ReactNode;
  venue?: string;
}) {
  const me = backend.uid;
  const [picked, setPicked] = useState<Card[]>([]);
  const [sent, setSent] = useState(-1);
  const [sort, setSort] = useState<keyof typeof SORTS>(() => (localStorage.getItem('b10-sort') === 'suit' ? 'suit' : 'rank'));
  const root = useRef<HTMLElement>(null);
  /** The player about to have something thrown at them. */
  const [aim, setAim] = useState<string | null>(null);
  const cards = [...(hand?.cards ?? [])].sort(SORTS[game.rules.runs ? sort : 'rank']);
  const selection = picked.filter((c) => cards.includes(c));
  const myTurn = game.turnId === me;
  const waiting = sent === game.version;
  const canDraw = myTurn && !waiting && game.phase === 'draw';
  const canThrow = myTurn && !waiting && game.phase === 'throw';
  const sum = total(cards);
  const justTook = selection.length === 1 && selection[0] === hand?.drawnFromPile;
  const reach = hand?.declareMax ?? DECLARE_MAX;
  const canDeclare = canDraw && !game.declarer && cards.length > 0 && sum <= reach;
  const legal = isThrow(selection, game.rules);
  const after = legal && !justTook ? total(cards.filter((c) => !selection.includes(c))) : null;

  // A move that never lands (refused, or lost on the way) frees the buttons again.
  useEffect(() => {
    if (!waiting) return;
    const id = setTimeout(() => setSent(-1), 4000);
    return () => clearTimeout(id);
  }, [waiting, sent]);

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
      [0, -10, 9, -7, 6, -3, 0].map((deg) => ({ rotate: `${deg}deg`, translate: `${deg * 1.5}px 0` })),
      { duration: 640 },
    );
    const chairs = [...(table?.querySelectorAll('[data-origin^="seat-"]:not(.out)') ?? [])];
    for (let card = 0; card < 7; card++) {
      chairs.forEach((chair, i) => flyBack(deck, chair, 650 + card * 110 + ((i + 1) * 110) / (chairs.length + 1)));
    }
  }, [dealing]);

  // Pairs, sets and runs get called out, and the pile takes the hit.
  const thrown = game.lastThrow;
  const combo = thrown.length > 1 ? thrown.join() : null;
  const bursting = useMoment(combo, 1200);
  const word = thrown.some((c) => rankOf(c) !== rankOf(thrown[0])) ? 'Run!' : thrown.length === 2 ? 'Pair!' : thrown.length === 3 ? 'Triple!' : `${thrown.length} of a kind!`;
  useEffect(() => {
    if (combo) sparks(root.current?.querySelector('[data-origin="pile"]') ?? null, thrown.length * 12, 220 + thrown.length * 50);
  }, [combo]);

  // Every turn is announced, once the deal and any bigger call-out are out of the way.
  const [ready, setReady] = useState(!dealing);
  useEffect(() => {
    if (ready) return;
    const id = setTimeout(() => setReady(true), calm() ? 0 : 2000);
    return () => clearTimeout(id);
  }, [ready]);
  const announce = useMoment(ready && !bursting && !called ? `${game.roundNo}-${game.turnNo}-${game.turnId}` : null, 1500);

  // Close to the match total is worth a warning glow.
  const danger = (score: number, limit = game.limit) => game.format === 'match' && !game.rounds && score >= limit * 0.8;
  const mine = game.players.find((p) => p.id === me);
  const myName = mine?.name ?? '';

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
    flyBack(find(move.took === null ? 'deck' : 'pile'), find(`seat-${game.turnId}`));
  }, [game, me]);

  const send = (action: Action) => {
    setSent(game.version);
    buzz(12);
    void backend.set(`${paths(code).actions}/${me}`, JSON.stringify({ v: game.version, nonce: Date.now(), action }));
  };
  const draw = (from: 'deck' | 'pile') => { play('draw'); setPicked([]); send({ type: 'draw', from }); };
  const power = (name: Power) => {
    play(name === 'peek' ? 'pop' : 'draw');
    send({ type: 'power', power: name, card: name === 'swap' ? selection[0] : undefined });
    setPicked([]);
  };
  const toggle = (card: Card) => {
    play('select');
    if (selection.includes(card)) return setPicked(selection.filter((c) => c !== card));
    // The newest pick goes last, so it lands on top of the pile.
    if (joins(selection, card, cards, game.rules)) return setPicked([...selection, card]);
    setPicked([card]);
  };
  /** Holding the whole set is the usual wish, so a second tap on a lone card takes its twins too. */
  const takeAll = (card: Card) => setPicked([...cards.filter((c) => c !== card && rankOf(c) === rankOf(card) && c !== hand?.drawnFromPile), card]);

  const nameOf = (id: string) => plainName(game.players.find((p) => p.id === id)?.name ?? '');
  const others = game.players.filter((p) => p.id !== me);
  // Seated in playing order from your left, so turns travel round the table.
  const mySeat = game.players.findIndex((p) => p.id === me);
  const ordered = [...game.players.slice(mySeat + 1), ...game.players.slice(0, Math.max(0, mySeat))];
  const compact = others.length > 3;
  const said = useBanter(game, seats.filter((s) => s.bot));

  let hint: ReactNode;
  if (declarer && myTurn && !waiting) hint = `${plainName(declarer.name)} declared. This is your last turn.`;
  else if (declarer && declarer.id === me) hint = <>You declared. Last turns<Dots /></>;
  else if (!myTurn) hint = <>{nameOf(game.turnId)} is thinking<Dots /></>;
  else if (canDeclare) hint = game.rules.doubles ? 'Declare, double the stakes, or draw to go lower.' : 'Declare now, or draw to go lower.';
  else if (canDraw) hint = 'Your turn — draw from the deck or the pile.';
  else if (!canThrow) hint = <>Sending<Dots /></>;
  else if (justTook) hint = "You can't throw back the card you just took.";
  else if (selection.length && !legal) hint = 'A run needs 3 or more in a row.';
  else if (selection.length === 1 && cards.some((c) => c !== selection[0] && rankOf(c) === rankOf(selection[0]))) hint = 'You have more of those — tap them to throw together.';
  else if (selection.length) hint = 'Ready when you are.';
  else if (hand?.drawn != null) hint = `You ${hand.drawnFromPile === null ? 'drew' : 'took'} ${label(hand.drawn)}. Now throw.`;
  else hint = 'Pick a card to throw.';

  const lastMove = game.lastMover ? game.moves[game.lastMover] : null;
  const caption = lastMove && lastMove.threw.length ? `${game.lastMover === me ? 'You' : nameOf(game.lastMover!)} threw ${cardsInWords(lastMove.threw)}` : '';

  let actions;
  if (canThrow) {
    const twins = selection.length === 1 ? cards.filter((c) => rankOf(c) === rankOf(selection[0]) && c !== hand?.drawnFromPile) : [];
    actions = (
      <>
        {twins.length > 1 && !isJoker(selection[0]) && <button className="btn slim" onClick={() => takeAll(selection[0])}>All {twins.length}</button>}
        <button className="btn gold big" disabled={!legal || justTook} onClick={() => { send({ type: 'throw', cards: selection }); setPicked([]); }}>
          {legal && !justTook ? <>Throw {cardsInWords(selection)} <em>→ {after}</em></> : selection.length && !justTook ? 'Pick the rest of the run' : 'Pick a card to throw'}
        </button>
      </>
    );
  } else if (canDraw) {
    actions = (
      <>
        {canDeclare && <button className="btn declare big" onClick={() => send({ type: 'declare' })}>Declare at {sum}</button>}
        {canDeclare && game.rules.doubles && (
          <button className="btn double big slim" aria-label="Declare and double the stakes" onClick={() => send({ type: 'declare', double: true })}><b>×2</b><small>Double</small></button>
        )}
        <button className={`btn big${canDeclare ? '' : ' gold'}`} onClick={() => draw('deck')}>{canDeclare && game.rules.doubles ? 'Draw' : 'Draw from deck'}</button>
      </>
    );
  } else {
    actions = <button className="btn big" disabled>{!myTurn ? `${nameOf(game.turnId)}’s turn` : <>Sending<Dots /></>}</button>;
  }

  return (
    <main className={`table${bursting && thrown.length > 2 ? ' shake' : ''}${myTurn ? ' my-turn' : ''}`} ref={root}>
      {bursting && <Burst text={word} />}
      {announce && (
        <div key={game.turnId} className={`turn-shout${myTurn ? ' mine' : ''}`} role="status">
          <b>{myTurn ? 'Your turn' : `${nameOf(game.turnId)}’s turn`}</b>
        </div>
      )}
      {called && declarer && (
        <button className="splash" onClick={() => setCalled(false)}>
          <Face name={declarer.name} />
          <b>{declarer.id === me ? 'You declare!' : `${plainName(declarer.name)} declares!`}</b>
          {game.doubled && <em className="doubled">Double or nothing</em>}
          <span>{declarer.id === me ? 'Everyone else gets one more turn.' : 'One more turn for everyone else.'}</span>
        </button>
      )}
      <header className="hud">
        <div className="round-info">
          <b>{venue ?? `Round ${game.roundNo}`}</b>
          <span>
            {game.rounds ? `Round ${game.roundNo} of ${game.rounds} · ` : venue ? `Round ${game.roundNo} · ` : ''}
            {game.format === 'match' && !game.rounds ? `to ${game.limit} · ` : ''}
            turn {Math.min(game.turnNo, TURNS_EACH)}/{TURNS_EACH}
          </span>
        </div>
        {game.deadline > 0 && <Timer key={game.deadline} backend={backend} deadline={game.deadline} mine={myTurn} />}
        {menu}
      </header>

      <section className="board">
        <ul className={`seats n${others.length}${compact ? ' compact' : ''}`}>
          {ordered.map((p) => {
            const move = game.moves[p.id];
            const at = ordered.indexOf(p) - (ordered.length - 1) / 2;
            return (
              <li key={p.id} data-origin={`seat-${p.id}`} onClick={onThrow && (() => setAim(aim === p.id ? null : p.id))} style={{ '--at': Math.abs(at) } as CSSProperties}
                className={`${p.id === game.turnId ? 'turn' : ''}${p.eliminated ? ' out' : ''}${!p.eliminated && danger(p.score, p.limit) ? ' danger' : ''}`}>
                <span className="portrait">
                  <Face name={p.name} />
                  {game.crown?.includes(p.id) && <i className="crown" role="img" aria-label="won the last game">👑</i>}
                  {!p.eliminated && <em key={p.cards} className="count" aria-label={p.cards < 0 ? 'cards hidden' : `${p.cards} cards`}>{p.cards < 0 ? '?' : p.cards}</em>}
                  {!!p.perks?.length && <span className="their-perks" title={p.perks.map((k) => PERKS[k].name).join(', ')}>{p.perks.map((k) => PERKS[k].icon).join('')}</span>}
                  {!online[p.id] && <i className="away" aria-label="away" />}
                </span>
                <b>{plainName(p.name)}</b>
                <span className="score">{p.id === game.declarer ? 'Declared!' : p.eliminated ? 'Out' : `${p.score} pts`}</span>
                {!compact && <span className="move" key={move ? moveInWords(move) : 'none'}>{p.id === game.turnId && !move?.took && game.phase === 'draw' ? <Dots /> : move ? moveInWords(move) : ''}</span>}
                {said?.id === p.id && <span key={said.key} className={`bubble${at < 0 ? ' left' : at > 0 ? ' right' : ''}`}>{said.text}</span>}
              </li>
            );
          })}
        </ul>

        <div className="centre-piles">
          <div className="stack-wrap">
            <button data-origin="deck" className={`card back deck${canDraw ? ' ready' : ''}`} disabled={!canDraw} onClick={() => draw('deck')} aria-label="Draw from the deck" />
            <small>{hand?.next != null ? `Next: ${label(hand.next)}` : `Deck · ${game.deckCount}`}</small>
          </div>
          <div className="stack-wrap">
            <div data-origin="pile" key={combo ?? 'single'} className={`pile${canDraw ? ' ready' : ''}${combo ? ' slam' : ''}`}>
              {!pile.length && <span className="card empty" aria-label="The pile is empty" />}
              {pile.map((c, i) => (
                <CardView key={c} card={c} onClick={canDraw && i === pile.length - 1 ? () => draw('pile') : undefined} />
              ))}
            </div>
            <small>Pile</small>
          </div>
        </div>
        <p className="caption" key={caption}>{caption}</p>
      </section>

      {aim && onThrow && (
        <div className="aim" role="group" aria-label={`Throw at ${nameOf(aim)}`}>
          <b>At {nameOf(aim)}</b>
          {THROWS.map((e) => <button key={e} aria-label={`Throw ${e}`} onClick={() => { onThrow(aim, e); setAim(null); }}>{e}</button>)}
          {onRename && <button className="chip" onClick={() => { onRename(aim); setAim(null); }}>Rename</button>}
          <button className="shut" aria-label="Cancel" onClick={() => setAim(null)}>✕</button>
        </div>
      )}
      {stake && <p className="stake-line">Last place: {stake}</p>}

      {hand?.peek && (
        <div className="peek" role="status">
          <b>{nameOf(hand.peek.of)} holds {total(hand.peek.cards)}</b>
          <span className="minihand open">{hand.peek.cards.map((c) => <CardView key={`peek-${c}`} card={c} />)}</span>
        </div>
      )}

      <p className="hint" role="status">{hint}</p>

      {!!mine?.perks?.length && (
        <div className="powers">
          {mine.perks.map((k) => {
            const pressable = k === 'swap' || k === 'redeal' || k === 'peek';
            if (!pressable) return <span key={k} className="perk-tag" title={PERKS[k].note}>{PERKS[k].icon} {PERKS[k].name}</span>;
            const ready = canDraw && !!hand?.powers?.includes(k) && (k !== 'swap' || selection.length === 1);
            return (
              <button key={k} className="chip power" disabled={!ready} title={PERKS[k].note} onClick={() => power(k)}>
                {PERKS[k].icon} {k === 'swap' && canDraw && hand?.powers?.includes(k) && selection.length !== 1 ? 'Pick a card to swap' : PERKS[k].name}
              </button>
            );
          })}
        </div>
      )}

      <div className="me-bar">
        <div className={`total${sum <= reach ? ' low' : ''}`}>
          <b><CountUp to={sum} /></b>
          <span>in hand</span>
        </div>
        <div className={`me${mine && !mine.eliminated && danger(mine.score, mine.limit) ? ' danger' : ''}`} data-origin={`seat-${me}`}>
          <Face name={myName} />
          {game.crown?.includes(me) && <i className="crown" role="img" aria-label="you won the last game">👑</i>}
          <span>
            <b>{mine?.score ?? 0} pts</b>
            {game.format === 'match' && !game.rounds && <i className="bar"><i style={{ width: `${Math.min(100, ((mine?.score ?? 0) / (mine?.limit ?? game.limit)) * 100)}%` }} /></i>}
          </span>
        </div>
        {game.rules.runs && (
          <button className="chip" onClick={() => { const next = sort === 'rank' ? 'suit' : 'rank'; localStorage.setItem('b10-sort', next); setSort(next); }}>
            By {sort}
          </button>
        )}
        {react}
      </div>

      <div className="hand" style={{ '--n': Math.max(2, cards.length) } as CSSProperties}>
        {cards.map((c, i) => (
          <CardView key={c} card={c} style={{ '--d': i - (cards.length - 1) / 2 } as CSSProperties} selected={selection.includes(c)} fresh={canThrow && c === hand?.drawn} onClick={() => toggle(c)} />
        ))}
        {hand && !cards.length && <p className="centre muted">{mine?.eliminated ? "You're out. Watching the rest." : 'No cards left.'}</p>}
      </div>

      <footer className="actions">{actions}</footer>
    </main>
  );
}
