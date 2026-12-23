import { useState } from 'react';
import { LEVELS, type Level } from '../game/bot';
import type { Format } from '../game/engine';
import { type Rules, maxPlayers } from '../game/rules';
import { HouseRules, saveRules, savedRules } from './HouseRules';

export function BotSetup({ onStart }: { onStart: (level: Level, bots: number, format: Format, rules: Rules) => void }) {
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState<Level>(() => (localStorage.getItem('b10-level') as Level) || 'medium');
  const [bots, setBots] = useState(2);
  const [format, setFormat] = useState<Format>('match');

  const [rules, setRules] = useState<Rules>(savedRules);
  const most = maxPlayers(rules) - 1;
  // Going back to one deck leaves fewer seats.
  const seated = Math.min(bots, most);

  if (!open) return <button onClick={() => setOpen(true)}>Play vs bots</button>;

  const pick = (selected: boolean) => ({ className: selected ? 'selected' : '', 'aria-pressed': selected });
  return (
    <section className="bots" aria-label="Play vs bots">
      <div className="three">
        {LEVELS.map((l) => (
          <button key={l.id} {...pick(level === l.id)} onClick={() => setLevel(l.id)}>{l.name}</button>
        ))}
      </div>
      <div className="stepper">
        <button aria-label="Fewer bots" disabled={seated <= 1} onClick={() => setBots(seated - 1)}>−</button>
        <span>{seated} {seated === 1 ? 'bot' : 'bots'}</span>
        <button aria-label="More bots" disabled={seated >= most} onClick={() => setBots(seated + 1)}>+</button>
      </div>
      <div className="toggle">
        <button {...pick(format === 'match')} onClick={() => setFormat('match')}>Match to 50</button>
        <button {...pick(format === 'single')} onClick={() => setFormat('single')}>Single round</button>
      </div>
      <HouseRules rules={rules} onChange={(r) => { setRules(r); saveRules(r); }} />
      <button className="primary" onClick={() => { localStorage.setItem('b10-level', level); onStart(level, seated, format, rules); }}>Start</button>
    </section>
  );
}
