/** The screens between the main menu and the table. */
import { type ReactNode, useState } from 'react';
import { LEVELS, type Level } from '../game/bot';
import type { Format } from '../game/engine';
import { type Rules, maxPlayers } from '../game/rules';
import type { SoloSetup } from '../net/solo';
import { Avatar } from './art/Avatar';
import { Icon } from './art/Icon';
import { HouseRules, saveRules, savedRules } from './HouseRules';
import { PlayerChip, ProfileSheet } from './Home';
import { MatchTotal, saveLimit, savedLimit } from './MatchTotal';
import { MenuButton } from './Menu';
import type { AvatarId } from './players';
import { TOUR, progress, venueOpen } from './progress';
import { play } from './sounds';
import { PERKS } from '../game/perks';
import { DAILY_ROUNDS, daily, dailySetup, dailyText, ordinal, twistFor } from './daily';
import { dayNumber } from './day';
import { STAGES, bestRun, choosePerk, newRun, run, saveRun } from './gauntlet';
import { lastChampion, leagueGames, standings, thisWeek } from './league';
import { plainName } from './players';
import { shareText } from './shareCard';
import { findFelt } from './theme';

export type BotChoice = SoloSetup;

function Page({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  return (
    <main className="page">
      <header className="topbar">
        <button className="round" aria-label="Back" onClick={() => { play('tap'); onBack(); }}><Icon name="back" /></button>
        <h1>{title}</h1>
        <MenuButton />
      </header>
      {children}
    </main>
  );
}

export const Stars = ({ n }: { n: number }) => (
  <span className="stars" aria-label={`${n} of 3 stars`}>
    {[1, 2, 3].map((i) => <Icon key={i} name="star" className={i <= n ? 'on' : ''} />)}
  </span>
);

export function Tour({ onBack, onPlay }: { onBack: () => void; onPlay: (index: number) => void }) {
  const [{ stars }] = useState(progress);
  return (
    <Page title="The Tour" onBack={onBack}>
      <p className="muted centre">Win a table to open the next. Stars: win, win uncaught, finish under half the limit.</p>
      <ol className="venues">
        {TOUR.map((v, i) => {
          const open = venueOpen(i, stars);
          const f = findFelt(v.felt);
          const current = open && !stars[v.id];
          return (
            <li key={v.id}>
              <button className={`venue${current ? ' current' : ''}${v.boss ? ' boss' : ''}`} disabled={!open} onClick={() => { play('select'); onPlay(i); }}
                ref={current ? (el) => el?.scrollIntoView({ block: 'center' }) : undefined}
                style={{ background: `radial-gradient(120% 140% at 80% 0%, ${f.light}, ${f.dark} 70%)` }}>
                <span className="venue-no">{i + 1}</span>
                <span className="venue-text">
                  <b>{v.name}</b>
                  <small>{v.blurb}</small>
                  <span className="venue-meta">{v.boss ? 'boss' : v.level} · to {v.limit}</span>
                </span>
                <span className="venue-side">
                  {open ? <Stars n={stars[v.id] ?? 0} /> : <Icon name="lock" />}
                  <span className="faces">{v.opponents.map((o) => <Avatar key={o} id={o} />)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </Page>
  );
}

export function QuickGame({ onBack, onStart }: { onBack: () => void; onStart: (choice: BotChoice) => void }) {
  const [level, setLevel] = useState<Level>(() => (localStorage.getItem('b10-level') as Level) || 'medium');
  const [bots, setBots] = useState(2);
  const [format, setFormat] = useState<Format>('match');
  const [rules, setRules] = useState<Rules>(savedRules);
  const [limit, setLimit] = useState(savedLimit);
  const most = maxPlayers(rules) - 1;
  // Going back to one deck leaves fewer seats.
  const seated = Math.min(bots, most);

  return (
    <Page title="Quick game" onBack={onBack}>
      <div className="seg" role="group" aria-label="Difficulty">
        {LEVELS.map((l) => <button key={l.id} className={level === l.id ? 'on' : ''} aria-pressed={level === l.id} onClick={() => { play('select'); setLevel(l.id); }}>{l.name}</button>)}
      </div>
      <div className="stepper panel">
        <button className="round" aria-label="Fewer bots" disabled={seated <= 1} onClick={() => setBots(seated - 1)}>−</button>
        <span>{seated} {seated === 1 ? 'opponent' : 'opponents'}</span>
        <button className="round" aria-label="More bots" disabled={seated >= most} onClick={() => setBots(seated + 1)}>+</button>
      </div>
      <div className="seg" role="group" aria-label="Length">
        <button className={format === 'match' ? 'on' : ''} aria-pressed={format === 'match'} onClick={() => setFormat('match')}>Match</button>
        <button className={format === 'single' ? 'on' : ''} aria-pressed={format === 'single'} onClick={() => setFormat('single')}>Single round</button>
      </div>
      {format === 'match' && <MatchTotal value={limit} onChange={(n) => { setLimit(n); saveLimit(n); }} />}
      <HouseRules rules={rules} onChange={(r) => { setRules(r); saveRules(r); }} />
      <div className="sticky">
        <button className="btn gold big" onClick={() => { play('tap'); localStorage.setItem('b10-level', level); onStart({ level, bots: seated, format, rules, limit }); }}>Deal me in</button>
      </div>
    </Page>
  );
}

export function Friends({ name, avatar, onProfile, onBack, onLeague, onCreate, onJoin, code, onCode, busy, error, testMode }: {
  name: string;
  avatar: AvatarId;
  onProfile: (name: string, avatar: AvatarId) => void;
  onBack: () => void;
  onLeague: () => void;
  onCreate: () => void;
  onJoin: () => void;
  code: string;
  onCode: (code: string) => void;
  busy: boolean;
  error: string;
  testMode: boolean;
}) {
  const [editing, setEditing] = useState(!name);
  return (
    <Page title="Friends" onBack={onBack}>
      <PlayerChip name={name} avatar={avatar} onClick={() => setEditing(true)} />
      <section className="panel stack">
        <p className="eyebrow">Got a code?</p>
        {/* Tablet keyboards add spaces and suggestions, so keep only the letters. */}
        <input className="code-input" aria-label="Room code" placeholder="ROOM CODE" value={code} autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false}
          onChange={(e) => onCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5))} onKeyDown={(e) => { if (e.key === 'Enter') onJoin(); }} />
        <button className={`btn${code.length === 5 ? ' gold' : ''}`} disabled={busy} onClick={onJoin}>Join table</button>
      </section>
      <section className="panel stack">
        <p className="eyebrow">Start your own</p>
        <p className="muted">Open a private table and send your friends the link.</p>
        <button className={`btn${code.length === 5 ? '' : ' gold'}`} disabled={busy} onClick={onCreate}>Create room</button>
      </section>
      <button className="btn" onClick={onLeague}><Icon name="trophy" />Friends' league</button>
      {error && <p className="error centre" role="alert">{error}</p>}
      {testMode && <p className="muted centre">Test mode: rooms work only between tabs of this browser.</p>}
      {editing && <ProfileSheet name={name} avatar={avatar} onSave={onProfile} onClose={() => setEditing(false)} />}
    </Page>
  );
}

export function DailyScreen({ onBack, onPlay }: { onBack: () => void; onPlay: () => void }) {
  const day = dayNumber();
  const [today] = useState(() => daily(day));
  const [note, setNote] = useState('');
  const setup = dailySetup(day);
  const result = today?.result;
  const share = async () => {
    const outcome = await shareText(dailyText(today!, location.origin + location.pathname));
    setNote(outcome === 'copied' ? 'Copied. Paste it to your friends.' : outcome === 'failed' ? "Couldn't share" : '');
  };
  return (
    <Page title="Daily Deal" onBack={onBack}>
      <section className="ticket">
        <p className="eyebrow">Day {day}</p>
        <h2>{twistFor(day).name}</h2>
        <p className="muted">Everyone gets these cards and these opponents today. {DAILY_ROUNDS} rounds, lowest score wins, one try.</p>
        <span className="faces big">{(setup.bots as Exclude<SoloSetup['bots'], number>).map((b) => <Avatar key={b} id={b} />)}</span>
      </section>
      {result ? (
        <section className="panel stack centre">
          <p className="marks" aria-label="Your rounds">{today!.marks.join('') || '—'}</p>
          <p>{result === 'quit' ? 'You gave this one up.' : <><b>{ordinal(result.place)} of {result.of}</b> with {result.score} points</>}</p>
          <button className="btn gold" onClick={share}><Icon name="share" />Share my result</button>
          {note && <p className="muted" role="status">{note}</p>}
          <p className="muted">New cards at midnight.</p>
        </section>
      ) : (
        <p className="muted centre">🟩 round won · 🟨 lost · 🟥 caught declaring</p>
      )}
      {!result && (
        <div className="sticky">
          <button className="btn gold big" onClick={() => { play('tap'); onPlay(); }}>{today ? 'Carry on' : "Play today's deal"}</button>
        </div>
      )}
    </Page>
  );
}

export function Gauntlet({ onBack, onFight }: { onBack: () => void; onFight: () => void }) {
  const [state, setState] = useState(run);
  const keep = (next: ReturnType<typeof run>) => { saveRun(next); setState(next); };
  const at = state?.stage ?? 0;
  const live = state && !state.over;
  return (
    <Page title="The Gauntlet" onBack={onBack}>
      <p className="muted centre">
        {state?.over === 'won' ? 'You ran the whole Gauntlet. Legendary.'
          : state?.over === 'lost' ? `Your run ended after ${at} ${at === 1 ? 'win' : 'wins'}.`
            : `${STAGES.length} fights. Pick a perk after each win. One loss ends the run.`}
        {bestRun() > 0 && ` Best: ${bestRun()} of ${STAGES.length}.`}
      </p>
      {state?.offer && (
        <section className="offer" aria-label="Choose a perk">
          <p className="eyebrow">Choose your perk</p>
          {state.offer.map((p, i) => (
            <button key={p} className="perk-card" style={{ animationDelay: `${i * 90}ms` }} onClick={() => { play('level'); keep(choosePerk(state, p)); }}>
              <i>{PERKS[p].icon}</i><span><b>{PERKS[p].name}</b><small>{PERKS[p].note}</small></span>
            </button>
          ))}
        </section>
      )}
      {!!state?.perks.length && (
        <ul className="perk-row" aria-label="Your perks">
          {state.perks.map((p) => <li key={p} title={PERKS[p].note}>{PERKS[p].icon} {PERKS[p].name}</li>)}
        </ul>
      )}
      <ol className="ladder">
        {STAGES.map((s, i) => (
          <li key={s.name} className={state && i < at ? 'beaten' : live && i === at ? 'next' : ''}>
            <span className="faces">{s.bots.map((b) => <Avatar key={b} id={b} />)}</span>
            <span>
              <b>{s.name}</b>
              <small>{s.boss ? `Boss: ${s.boss.map((p) => PERKS[p].name.toLowerCase()).join(', ')}${s.veil ? ', hidden cards' : ''}` : `${s.level} · to ${s.limit}`}</small>
            </span>
            {state && i < at && <Icon name="check" className="gold-text" />}
          </li>
        ))}
      </ol>
      {!state?.offer && (
        <div className="sticky">
          {live
            ? <button className="btn gold big" onClick={() => { play('tap'); onFight(); }}>Fight {STAGES[at].name}</button>
            : <button className="btn gold big" onClick={() => { play('tap'); keep(newRun()); }}>{state ? 'Start a new run' : 'Start a run'}</button>}
        </div>
      )}
    </Page>
  );
}

export function League({ me, onBack }: { me: string; onBack: () => void }) {
  const [games] = useState(leagueGames);
  const [span, setSpan] = useState<'week' | 'all'>('week');
  const [note, setNote] = useState('');
  const table = span === 'week' ? thisWeek(games) : standings(games);
  const champion = lastChampion(games);
  const mine = plainName(me);
  const share = async () => {
    const lines = table.map((r, i) => `${i + 1}. ${r.name} ${r.wins} ${r.wins === 1 ? 'win' : 'wins'} from ${r.games}`);
    const outcome = await shareText(`Below 10 · ${span === 'week' ? "this week's league" : 'all-time league'}\n${lines.join('\n')}\n${location.origin}${location.pathname}`);
    setNote(outcome === 'copied' ? 'Copied' : outcome === 'failed' ? "Couldn't share" : '');
  };
  return (
    <Page title="Friends' league" onBack={onBack}>
      <div className="seg">
        <button className={span === 'week' ? 'on' : ''} aria-pressed={span === 'week'} onClick={() => setSpan('week')}>This week</button>
        <button className={span === 'all' ? 'on' : ''} aria-pressed={span === 'all'} onClick={() => setSpan('all')}>All time</button>
      </div>
      {champion && <p className="centre champion-line">👑 Last week's champion: <b>{champion}</b></p>}
      {table.length ? (
        <>
          <ol className="table-list">
            {table.map((r, i) => (
              <li key={r.name} className={r.name === mine ? 'me-row' : ''}>
                <em>{i === 0 && r.wins > 0 ? '👑' : i + 1}</em>
                <b>{r.name}</b>
                <span className="muted">{r.games} played</span>
                <strong>{r.wins}</strong>
              </li>
            ))}
          </ol>
          <button className="btn" onClick={share}><Icon name="share" />Send the table to the group</button>
          {note && <p className="muted centre" role="status">{note}</p>}
        </>
      ) : (
        <p className="muted centre">{span === 'week' ? 'No games with friends yet this week.' : 'Play a game with friends to start the table.'}</p>
      )}
      <p className="muted centre fine">Counts the games played on this device with other people. Head-to-head records are under My record.</p>
    </Page>
  );
}
