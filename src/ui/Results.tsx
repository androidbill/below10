import { type ReactNode, useEffect, useRef, useState } from 'react';
import { total } from '../game/cards';
import { DOUBLE_BONUS, ZERO_BONUS } from '../game/engine';
import { highlight } from '../game/highlights';
import { awards } from '../game/tally';
import { type PublicState, type Seat, rematchVotes } from '../net/room';
import type { Screen } from './App';
import { Face } from './art/Avatar';
import { Icon } from './art/Icon';
import { CardView } from './CardView';
import { afterGame, losers } from '../game/night';
import { type Award, night, recap, recordRound, rivals } from './night';
import { Sheet } from './Sheet';
import { Burst, CountUp, useFit, useMoment } from './effects';
import { cheer, sparks } from './fx';
import { daily, dailyText, finishDaily, markRound, ordinal } from './daily';
import { recordFight, run } from './gauntlet';
import { recordLeague } from './league';
import { calm } from './motion';
import { plainName } from './players';
import { type Reward, TOUR, type Venue, levelFor, rankName, recordProgress, venueOpen, progress } from './progress';
import { type Shared, shareMoment, shareResult, shareText } from './shareCard';
import { buzz, play } from './sounds';
import { ACHIEVEMENTS, recordGame } from './stats';
import { BACKS, CHEERS, FACES, FELTS, backImage, savedCheer } from './theme';

const SPLASH_MS = 1300;
/** Long enough to read the name and hear the fanfare out. */
const DECLARE_MS = 2200;
const HAND_MS = 750;
/** The last hand is held back for the drum roll. */
const LAST_MS = 1500;

export function Results({ game, me, code, stake, isHost, level, solo, mode, stage, venue, seats, online, menu, onNext, onVote, onRematch, onMenu, onVenue, react }: {
  game: PublicState;
  me: string;
  isHost: boolean;
  code: string;
  /** What last place has to do, in a room with friends. */
  stake?: string;
  solo: boolean;
  mode?: 'daily' | 'gauntlet';
  /** Which Gauntlet fight this is. */
  stage?: number;
  level?: 'easy' | 'medium' | 'hard';
  venue?: Venue;
  seats: (Seat & { id: string })[];
  online: Record<string, string>;
  menu: ReactNode;
  onNext: () => void;
  onVote: () => void;
  onRematch: () => void;
  onMenu: (to?: Screen) => void;
  onVenue?: (index: number) => void;
  react: ReactNode;
}) {
  const result = game.result!;
  const player = (id: string) => game.players.find((p) => p.id === id);
  const name = (id: string) => (id === me ? 'You' : plainName(player(id)?.name ?? '?'));
  const winners = (ids: string[]) => `${ids.map(name).join(' and ')} ${ids.length > 1 || ids[0] === me ? 'win' : 'wins'}`;
  // In the Gauntlet, being put out ends the fight even if others play on.
  const out = mode === 'gauntlet' && !!player(me)?.eliminated;
  const over = game.status === 'matchOver' || out;
  const iWon = game.winners.includes(me);

  // Hands turn over one at a time: the declarer's first, then from the highest down, so the threat is last.
  const order = game.players.map((p) => p.id).filter((id) => result.hands[id]);
  order.sort((a, b) => Number(b === result.declarer) - Number(a === result.declarer) || total(result.hands[b]) - total(result.hands[a]));
  // -1 is the splash, then the number of hands showing.
  const [shown, setShown] = useState(() => (calm() && result.declarer === null ? order.length : -1));
  // With the last chance rule the declare was already called out at the table.
  const announced = result.declarer !== null && game.rules.lastTurn;
  const declarerName = name(result.declarer ?? '');
  const done = shown >= order.length;
  useEffect(() => {
    if (done) return;
    const last = shown === order.length - 1 && order.length > 1;
    const wait = shown >= 0 ? (last ? LAST_MS : HAND_MS) : result.declarer === null || announced ? SPLASH_MS : DECLARE_MS;
    if (last && !calm()) play('drum');
    const id = setTimeout(() => setShown((n) => (calm() ? order.length : n + 1)), wait);
    return () => clearTimeout(id);
  }, [shown, done, order.length, result.declarer, announced]);

  const heard = useRef({ declare: false, end: false });
  useEffect(() => {
    if (shown > 0 && !done) play('draw');
  }, [shown, done]);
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
      } else if (!over) {
        play('roundOver', calm() ? 0.7 : 0);
        if (result.winners.includes(me)) cheer(savedCheer(), 60);
      }
    }
  }, [done, over, result.declarer, result.declarerBeaten, announced]);

  const [sent, setSent] = useState('');
  const tell = async (share: () => Promise<Shared>) => {
    const outcome = await share();
    setSent(outcome === 'copied' ? 'Copied' : outcome === 'saved' ? 'Picture saved' : outcome === 'failed' ? "Couldn't share" : '');
  };
  // Filed as soon as the round ends, so leaving early doesn't lose it.
  useEffect(() => {
    if (mode !== 'daily') return;
    markRound(game.roundNo, result.winners.includes(me) ? '🟩' : result.declarer === me && result.declarerBeaten ? '🟥' : '🟨');
  }, [game.version]);

  // Knocked out in an earlier game of the night, so only watching this one.
  const watching = !!game.knockout?.out.includes(me);
  useEffect(() => {
    if (solo) return;
    recordRound(code, `${game.version}:${game.roundNo}`, {
      me,
      names: Object.fromEntries(game.players.map((p) => [p.id, plainName(p.name)])),
      declarer: result.declarer,
      declarerBeaten: result.declarerBeaten,
      declared: result.declarer === null ? 0 : total(result.hands[result.declarer]),
      winners: result.winners,
      added: result.added,
    });
  }, [game.version]);
  const [recapping, setRecapping] = useState(false);

  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [reward, setReward] = useState<Reward | null>(null);
  const [shareNote, setShareNote] = useState('');
  const named = game.players.map((p) => ({ ...p, name: plainName(p.name) }));
  const champions = game.winners.map((id) => plainName(player(id)?.name ?? '?')).join(' and ');
  const share = async () => {
    const outcome = await shareResult({
      winners: champions,
      players: [...named]
        .sort((a, b) => Number(game.winners.includes(b.id)) - Number(game.winners.includes(a.id)) || a.score - b.score)
        .map((p) => ({ name: p.name, score: p.score, won: game.winners.includes(p.id) })),
      awards: awards(named, game.tally),
    });
    setShareNote(outcome === 'saved' ? 'Picture saved' : outcome === 'failed' ? "Couldn't make the picture" : '');
  };
  useEffect(() => {
    if (!over || watching) return;
    // Version and deal numbers together mark out one game on this device.
    const id = `${game.players.map((p) => `${p.id}-${p.score}`).join()}:${game.version}:${game.roundNo}`;
    const fresh = recordGame(id, {
      won: iWon,
      tally: game.tally[me],
      level: solo ? level : undefined,
      others: named.filter((p) => p.id !== me).map((p) => ({ name: p.name, won: game.winners.includes(p.id) })),
    });
    if (fresh.length) setUnlocked(fresh);
    const score = player(me)?.score ?? 0;
    const earned = recordProgress({ id, won: iWon, tally: game.tally[me], score, limit: game.limit, venue: venue?.id, mode });
    if (earned) setReward(earned);
    if (mode === 'daily') finishDaily({ score, place: 1 + game.players.filter((p) => p.score < score).length, of: game.players.length });
    if (mode === 'gauntlet' && stage !== undefined) recordFight(stage, iWon);
    if (!solo) recordLeague({ id: `${new Date().toDateString()}:${id}`, at: Date.now(), players: named.filter((p) => !game.knockout?.out.includes(p.id)).map((p) => p.name), winners: game.winners.map((w) => plainName(player(w)?.name ?? '?')) });
  }, [over, game.version]);
  const played = Object.values(game.wins).reduce((a, b) => a + b, 0);

  // Caught first, then anyone knocked out, then the winner.
  const caught = useMoment(done && result.declarerBeaten ? 'caught' : null, 2300);
  const fallen = game.players.filter((p) => p.eliminated && result.hands[p.id]).map((p) => name(p.id));
  const [ready, setReady] = useState(false);
  // The next round can't be called until everyone has had time to read this one.
  const [read, setRead] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setRead(true), 5000);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!done) return;
    const wait = result.declarerBeaten ? 2300 : 0;
    const ids = [
      setTimeout(() => { if (fallen.length && game.format === 'match') play('out'); }, wait),
      setTimeout(() => setReady(true), wait + (fallen.length && game.format === 'match' ? 1600 : 900)),
    ];
    return () => ids.forEach(clearTimeout);
  }, [done]);
  const knockedOut = useMoment(done && !result.declarerBeaten && fallen.length && game.format === 'match' ? 'out' : null, 1600);
  const knockedAfter = useMoment(done && result.declarerBeaten && fallen.length && game.format === 'match' && !caught ? 'out' : null, 1600);

  // The champion gets the whole screen once the hands have been seen.
  const [celebrating, setCelebrating] = useState(true);
  const finale = over && ready && celebrating;
  useEffect(() => {
    if (!finale) return;
    if (iWon) {
      play('win');
      buzz([80, 60, 80, 60, 300]);
      cheer(savedCheer(), 200);
    } else play('roundOver');
  }, [finale]);

  const declared = result.declarer === null ? 0 : total(result.hands[result.declarer]);
  const tag = (id: string) => {
    if (id === result.declarer) return 'Declared';
    if (result.declarer === null) return '';
    const sum = total(result.hands[id]);
    return sum < declared ? 'Lower!' : sum === declared ? 'Matched!' : '';
  };

  const body = useRef<HTMLDivElement>(null);
  useFit(body);

  const called = (id: string) => (id === me ? 'You' : plainName(player(id)?.name ?? '?'));
  const night_ = over && !solo ? recap(night(code)) : [];
  const stands = over ? afterGame(game) : null;
  const last = over && stake && !solo ? losers(game) : [];
  // How it now stands between you and whoever you just caught, or were caught by.
  const feud = !solo && done && result.declarer !== null && result.declarerBeaten
    ? (result.declarer === me ? result.winners : result.winners.includes(me) ? [result.declarer] : [])
      .map((id) => ({ id, r: rivals()[id] })).filter((x) => x.r)
    : [];

  const moment = highlight(result, (id) => (id === me ? 'You' : plainName(player(id)?.name ?? '?')));
  const penalty = result.declarer === null ? 0 : result.added[result.declarer] - declared;
  const today = mode === 'daily' && over ? daily() : null;
  const venueAt = venue ? TOUR.indexOf(venue) : -1;
  const nextVenue = venueAt >= 0 && venueAt < TOUR.length - 1 && venueOpen(venueAt + 1, progress().stars) ? venueAt + 1 : -1;

  return (
    <main className={`page results${caught ? ' shake' : ''}`}>
      {recapping && <Recap awards={night_} onClose={() => setRecapping(false)} />}
      {caught && <Burst kind="caught" text="CAUGHT!" note={`${declarerName} got caught out: +${penalty}`} />}
      {(knockedOut || knockedAfter) && <Burst kind="out" text="OUT!" note={`${fallen.join(' and ')} reached ${game.limit}`} />}
      {shown < 0 && (
        <button className="splash" onClick={() => setShown(0)}>
          {result.declarer !== null && <Face name={player(result.declarer)?.name ?? ''} />}
          <b>{result.declarer === null ? "Time's up!" : announced ? 'Hands up!' : `${declarerName} ${result.declarer === me ? 'declare' : 'declares'}!`}</b>
          {result.doubled && <em className="doubled">Double or nothing</em>}
          <span>{result.declarer === null ? 'No turns left.' : announced ? `${declarerName} declared, at ${declared}.` : `Declared at ${declared}.`}</span>
        </button>
      )}
      {finale && (
        <Finale game={game} me={me} venue={venue} mode={mode} iWon={iWon} reward={reward} unlocked={unlocked} onDone={() => setCelebrating(false)} />
      )}

      <header className="topbar"><span />
        <h1>{over ? 'Final result' : game.rounds ? `Round ${game.roundNo} of ${game.rounds}` : `Round ${game.roundNo}`}</h1>
        {menu}
      </header>
      <div className="fit-box">
      <div className="fit" ref={body}>
      <h2 className="verdict" role="status">{!done ? 'Who went lowest?' : out && !game.winners.length ? "You're out" : over ? `${winners(game.winners)} the game!` : `${winners(result.winners)} the round`}</h2>
      <p className="muted centre">
        {!done
          ? 'Turning over the hands…'
          : result.declarer === null
            ? 'Nobody declared, so the lowest hand wins.'
            : game.rules.zeroBonus && !result.declarerBeaten && declared === 0
              ? `${declarerName} declared at 0: everyone else gets +${ZERO_BONUS}.`
              : result.declarerBeaten
                ? `${declarerName} declared and got caught: +${penalty}.`
                : `${declarerName} declared and ${result.declarer === me ? 'were' : 'was'} lowest.${result.doubled ? ` Doubled: everyone else +${DOUBLE_BONUS}.` : ''}`}
      </p>

      {done && moment && (
        <div className="highlight">
          <span><b>{moment.title}</b><small>{moment.note}</small></span>
          <button className="round" aria-label="Share this moment" onClick={() => void tell(() => shareMoment(moment.title, moment.note))}><Icon name="share" /></button>
        </div>
      )}

      {feud.map(({ id, r }) => <p key={id} className="feud">You and {r.name}: you've caught them {r.caught}×, they've caught you {r.caughtBy}×</p>)}
      {done && stands && (
        <p className="feud">
          {stands.champion ? `🏆 ${called(stands.champion)} ${stands.champion === me ? 'are' : 'is'} the knockout champion!`
            : stands.gone ? `${called(stands.gone)} ${stands.gone === me ? 'are' : 'is'} knocked out · ${stands.left.length} left` : ''}
          {stands.out.length > 0 && <small>Out so far: {stands.out.map(called).join(' → ')}</small>}
        </p>
      )}
      {done && last.length > 0 && <p className="forfeit"><b>{last.map(called).join(' and ')}</b> came last: {stake}</p>}

      <ul className={`reveal${game.players.length > 4 ? ' dense' : ''}`}>
        {[...order, ...game.players.map((p) => p.id).filter((id) => !result.hands[id])].map((id, i) => {
          const p = player(id)!;
          const cards = result.hands[id];
          const open = !cards || i < shown;
          const won = done && result.winners.includes(id);
          return (
            <li key={id} className={`${won ? 'won' : ''}${!cards || (done && p.eliminated) ? ' out' : ''}`} style={{ animationDelay: `${i * 60}ms` }}>
              <Face name={p.name} />
              <div className="who">
                <b>{name(id)}{won && <Icon name="trophy" className="gold-text" />}</b>
                {open && cards && tag(id) && <small className="tag">{tag(id)}</small>}
                {!cards && <small className="muted">Sat out</small>}
              </div>
              <div className="score">
                {done && result.added[id] !== undefined && <em className={result.added[id] ? '' : 'free'}>+{result.added[id]}</em>}
                <span>{done ? <><CountUp to={p.score} /> pts{p.eliminated ? ' · out' : ''}</> : ''}</span>
              </div>
              {cards && (
                <div className={`minihand${open ? ' open' : ''}`}>
                  {cards.map((c, k) => (open
                    ? <CardView key={c} card={c} style={{ animationDelay: `${k * 45}ms` }} />
                    : <span key={c} className="card back" />))}
                  <strong>{open ? <CountUp to={total(cards)} /> : '?'}</strong>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {done && over && (
        <>
          {played > 1 && (
            <p className="centre">
              <b>Series</b> {[...named].sort((a, b) => (game.wins[b.id] ?? 0) - (game.wins[a.id] ?? 0)).map((p) => `${p.name} ${game.wins[p.id] ?? 0}`).join(' · ')}
            </p>
          )}
          <ul className="medals">
            {awards(named, game.tally).map((a) => (
              <li key={a.title}><i>{a.icon}</i><div><b>{a.title}</b><span>{a.who} · {a.note}</span></div></li>
            ))}
          </ul>
          {today ? (
            <>
              {today.result && today.result !== 'quit' && (
                <p className="centre"><span className="marks">{today.marks.join('')}</span><br />Day {today.day}: <b>{ordinal(today.result.place)} of {today.result.of}</b> with {today.result.score} points</p>
              )}
              <button className="btn gold" onClick={() => void tell(() => shareText(dailyText(today, location.origin + location.pathname)))}><Icon name="share" />Share my deal</button>
            </>
          ) : (
            <div className="pair">
              <button className="btn" onClick={share}><Icon name="share" />Share result</button>
              {night_.length > 0 && <button className="btn" onClick={() => setRecapping(true)}>🌙 Tonight's recap</button>}
            </div>
          )}
          {shareNote && <p className="muted centre" role="status">{shareNote}</p>}
        </>
      )}

      {sent && <p className="muted centre" role="status">{sent}</p>}
      </div>
      </div>

      <div className="sticky">
        <div className="row-gap">
          {react}
          <div className="grow">
            {!done ? (
              <button className="btn" onClick={() => setShown(order.length)}>Skip</button>
            ) : over && mode === 'gauntlet' ? (
              <button className="btn gold big" onClick={() => onMenu('gauntlet')}>{run()?.offer ? 'Choose your perk' : 'Back to the Gauntlet'}</button>
            ) : over && mode === 'daily' ? (
              <button className="btn gold big" onClick={() => onMenu()}>Main menu</button>
            ) : over ? (
              <>
                {venue && nextVenue >= 0 && onVenue && <button className="btn gold big" onClick={() => onVenue(nextVenue)}>Next: {TOUR[nextVenue].name}</button>}
                {solo ? (
                  <button className={`btn${venue && nextVenue >= 0 ? '' : ' gold big'}`} onClick={onRematch}>Play again</button>
                ) : (
                  <PlayAgain me={me} isHost={isHost} votes={rematchVotes(seats, game.version)} online={online} onVote={onVote} onStart={onRematch} />
                )}
                {venue
                  ? <button className="btn" onClick={() => onMenu('tour')}>Tour map</button>
                  : <button className="btn" onClick={() => onMenu()}>{!solo && isHost ? 'End game · Main menu' : 'Main menu'}</button>}
              </>
            ) : (
              <>
                <button className={`btn gold big${read ? '' : ' held'}`} disabled={!read} onClick={onNext}>{solo && player(me)?.eliminated ? 'Watch the next round' : 'Next round'}</button>
                {venue && player(me)?.eliminated && onVenue && <button className="btn" onClick={() => onVenue(venueAt)}>Try this table again</button>}
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function Finale({ game, me, venue, mode, iWon, reward, unlocked, onDone }: {
  game: PublicState;
  me: string;
  venue?: Venue;
  mode?: 'daily' | 'gauntlet';
  iWon: boolean;
  reward: Reward | null;
  unlocked: string[];
  onDone: () => void;
}) {
  // Someone put out of a Gauntlet fight has no winner to look at yet.
  const champion = game.players.find((p) => p.id === (iWon ? me : game.winners[0] ?? game.players.find((o) => !o.eliminated)?.id));
  const before = levelFor(reward?.before ?? 0);
  const after = levelFor(reward?.after ?? 0);
  const [filled, setFilled] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const up = after.level > before.level;
  const inner = useRef<HTMLDivElement>(null);
  useFit(inner);
  useEffect(() => {
    if (!reward) return;
    const ids = [
      ...Array.from({ length: reward.stars }, (_, i) => setTimeout(() => { play('star'); sparks(box.current?.querySelectorAll('.big-stars .icon')[i] ?? null, 22); }, 900 + i * 320)),
      setTimeout(() => setFilled(true), 700),
      setTimeout(() => { if (up) { play('level'); sparks(box.current?.querySelector('.xp') ?? null, 60, 420); } }, 1900),
    ];
    return () => ids.forEach(clearTimeout);
  }, [reward]);

  const gifts = reward ? [...BACKS.map((b) => ({ ...b, kind: 'Card back', look: `${backImage(b)} center / cover` })), ...FELTS.map((f) => ({ ...f, kind: 'Table felt', look: `radial-gradient(circle at 50% 35%, ${f.light}, ${f.dark})` }))]
    .filter((x) => x.level > before.level && x.level <= after.level) : [];
  // Cards and effects that levelling has just opened.
  const also = reward ? [...FACES.map((f) => ({ ...f, kind: 'Card faces' })), ...CHEERS.map((f) => ({ ...f, kind: 'Victory effect' }))]
    .filter((x) => 'level' in x.unlock && x.unlock.level > before.level && x.unlock.level <= after.level) : [];
  const shown = filled ? after : before;

  return (
    <div className="finale" ref={box}>
      <div className="finale-in" ref={inner}>
        <div className={`champion${iWon ? '' : ' lost'}`}>
          {iWon && <span className="rays" aria-hidden="true" />}
          <Face name={champion?.name ?? ''} />
        </div>
        <h2>{iWon ? 'Victory!' : mode === 'gauntlet' ? 'Run over' : `${game.winners.map((id) => plainName(game.players.find((p) => p.id === id)?.name ?? '?')).join(' and ')} wins`}</h2>
        {venue && <p className="muted">{venue.name}</p>}
        {venue && (
          <span className="big-stars" aria-label={`${reward?.stars ?? 0} of 3 stars`}>
            {[1, 2, 3].map((i) => <Icon key={i} name="star" className={i <= (reward?.stars ?? 0) ? 'on' : ''} />)}
          </span>
        )}
        {reward && (
          <section className="xp panel">
            <ul>{reward.lines.map(([label, n], i) => <li key={label} style={{ animationDelay: `${300 + i * 110}ms` }}><span>{label}</span><b>+{n}</b></li>)}</ul>
            <div className="xp-head">
              <b>Level {shown.level} · {rankName(shown.level)}</b>
              <span className="muted">{shown.into} / {shown.step} XP</span>
            </div>
            <i className="bar"><i key={shown.level} style={{ width: `${(shown.into / shown.step) * 100}%` }} /></i>
          </section>
        )}
        {gifts.map((g) => (
          <p key={g.kind + g.id} className="unlock"><i style={{ background: g.look }} /><span><small>{g.kind} unlocked</small><b>{g.name}</b></span></p>
        ))}
        {also.map((g) => (
          <p key={g.kind + g.id} className="unlock"><em>✨</em><span><small>{g.kind} unlocked</small><b>{g.name}</b></span></p>
        ))}
        {ACHIEVEMENTS.filter((a) => unlocked.includes(a.id)).map((a) => (
          <p key={a.id} className="unlock"><em>{a.icon}</em><span><small>Achievement</small><b>{a.title}</b></span></p>
        ))}
        <button className="btn gold big" onClick={onDone}>Continue</button>
      </div>
    </div>
  );
}

function Recap({ awards, onClose }: { awards: Award[]; onClose: () => void }) {
  const [note, setNote] = useState('');
  const share = async () => {
    const outcome = await shareText(['Below 10: tonight', ...awards.map((a) => `${a.icon} ${a.title}: ${a.who} (${a.note})`)].join('\n'));
    setNote(outcome === 'copied' ? 'Copied' : outcome === 'failed' ? "Couldn't share" : '');
  };
  return (
    <Sheet title="Tonight's recap" onClose={onClose}>
      <ul className="medals">
        {awards.map((a) => <li key={a.title}><i>{a.icon}</i><div><b>{a.title}</b><span>{a.who} · {a.note}</span></div></li>)}
      </ul>
      <button className="btn gold" onClick={share}><Icon name="share" />Share the recap</button>
      {note && <p className="muted centre" role="status">{note}</p>}
    </Sheet>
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
  if (people.length < 2) return <p className="centre muted">Everyone else has left.</p>;
  return (
    <>
      <ul className="votes" aria-live="polite">
        {people.map((s) => {
          const yes = ready.includes(s);
          const you = s.id === me;
          return (
            <li key={s.id} className={yes ? 'yes' : ''}>
              {you ? 'You' : plainName(s.name)}
              <span>{yes ? (you ? 'want to play again' : 'wants to play again') : online[s.id] ? 'not yet' : 'away'}</span>
            </li>
          );
        })}
      </ul>
      <button className="btn gold big" disabled={voted} onClick={onVote}>
        {voted ? 'Waiting for the others' : 'Play again'} · {ready.length}/{people.length}
      </button>
      {isHost && voted && ready.length >= 2 && ready.length < people.length && (
        <button className="btn" onClick={onStart}>Start now with {ready.length}</button>
      )}
    </>
  );
}
