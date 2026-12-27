/** The screens between the main menu and the table. */
import { type ReactNode, useState } from 'react';
import { LEVELS, type Level } from '../game/bot';
import type { Format } from '../game/engine';
import { type Rules, maxPlayers } from '../game/rules';
import type { BotId } from '../net/solo';
import { Avatar } from './art/Avatar';
import { Icon } from './art/Icon';
import { HouseRules, saveRules, savedRules } from './HouseRules';
import { PlayerChip, ProfileSheet } from './Home';
import { MatchTotal, saveLimit, savedLimit } from './MatchTotal';
import { MenuButton } from './Menu';
import type { AvatarId } from './players';
import { TOUR, progress, venueOpen } from './progress';
import { play } from './sounds';
import { findFelt } from './theme';

export interface BotChoice { level: Level; bots: number | BotId[]; format: Format; rules: Rules; limit: number; venue?: string }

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
              <button className={`venue${current ? ' current' : ''}`} disabled={!open} onClick={() => { play('select'); onPlay(i); }}
                ref={current ? (el) => el?.scrollIntoView({ block: 'center' }) : undefined}
                style={{ background: `radial-gradient(120% 140% at 80% 0%, ${f.light}, ${f.dark} 70%)` }}>
                <span className="venue-no">{i + 1}</span>
                <span className="venue-text">
                  <b>{v.name}</b>
                  <small>{v.blurb}</small>
                  <span className="venue-meta">{v.level} · to {v.limit}</span>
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

export function Friends({ name, avatar, onProfile, onBack, onCreate, onJoin, code, onCode, busy, error, testMode }: {
  name: string;
  avatar: AvatarId;
  onProfile: (name: string, avatar: AvatarId) => void;
  onBack: () => void;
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
      {error && <p className="error centre" role="alert">{error}</p>}
      {testMode && <p className="muted centre">Test mode: rooms work only between tabs of this browser.</p>}
      {editing && <ProfileSheet name={name} avatar={avatar} onSave={onProfile} onClose={() => setEditing(false)} />}
    </Page>
  );
}
