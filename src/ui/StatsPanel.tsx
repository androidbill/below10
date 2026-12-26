import { useState } from 'react';
import { ACHIEVEMENTS, type Bucket, combined, stats } from './stats';

const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '–');

function Figures({ b }: { b: Bucket }) {
  const figures: [string, string | number][] = [
    ['Games played', b.games], ['Games won', b.wins], ['Win rate', percent(b.wins, b.games)],
    ['Win streak', b.streak], ['Best streak', b.best], ['Rounds won', `${b.roundsWon}/${b.rounds}`],
    ['Declares that worked', percent(b.declares, b.declares + b.caught)], ['Good declares', b.declares], ['Times caught', b.caught],
    ['Declarers you caught', b.catches], ['Lowest declare', b.lowest ?? '–'], ['Worst catch', b.worstCatch ? `+${b.worstCatch}` : '–'],
    ['Biggest throw', b.biggestThrow || '–'],
  ];
  return (
    <dl className="stats">
      {figures.map(([label, n]) => <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}
    </dl>
  );
}

export function StatsPanel() {
  const [s] = useState(stats);
  const [view, setView] = useState<'all' | 'online' | 'bots'>('all');
  const rivals = Object.entries(s.rivals).sort((a, b) => b[1].you + b[1].them - a[1].you - a[1].them);
  return (
    <>
      <h2>My stats</h2>
      <div className="three">
        {([['all', 'All'], ['online', 'With people'], ['bots', 'Vs bots']] as const).map(([id, name]) => (
          <button key={id} className={view === id ? 'selected' : ''} aria-pressed={view === id} onClick={() => setView(id)}>{name}</button>
        ))}
      </div>
      <Figures b={view === 'all' ? combined(s) : s[view]} />
      {view !== 'bots' && rivals.length > 0 && (
        <>
          <p className="group">Head to head</p>
          <ul className="rivals">
            {rivals.map(([name, r]) => <li key={name}><b>{name}</b><span>You {r.you} · {r.them} them</span></li>)}
          </ul>
        </>
      )}
      <p className="group">Achievements · {Object.keys(s.earned).length} of {ACHIEVEMENTS.length}</p>
      <ul className="awards">
        {ACHIEVEMENTS.map((a) => (
          <li key={a.id} className={s.earned[a.id] ? '' : 'locked'}>
            <i>{a.icon}</i>
            <div><b>{a.title}</b><span>{a.note}{s.earned[a.id] ? ` · ${s.earned[a.id]}` : ''}</span></div>
          </li>
        ))}
      </ul>
    </>
  );
}
