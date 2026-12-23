import { useState } from 'react';
import { LEVELS, type Level } from '../game/bot';
import type { Format } from '../game/engine';

export function BotSetup({ onStart }: { onStart: (level: Level, bots: number, format: Format) => void }) {
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState<Level>(() => (localStorage.getItem('b10-level') as Level) || 'medium');
  const [bots, setBots] = useState(2);
  const [format, setFormat] = useState<Format>('match');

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
        <button aria-label="Fewer bots" disabled={bots <= 1} onClick={() => setBots(bots - 1)}>−</button>
        <span>{bots} {bots === 1 ? 'bot' : 'bots'}</span>
        <button aria-label="More bots" disabled={bots >= 5} onClick={() => setBots(bots + 1)}>+</button>
      </div>
      <div className="toggle">
        <button {...pick(format === 'match')} onClick={() => setFormat('match')}>Match to 50</button>
        <button {...pick(format === 'single')} onClick={() => setFormat('single')}>Single round</button>
      </div>
      <button className="primary" onClick={() => { localStorage.setItem('b10-level', level); onStart(level, bots, format); }}>Start</button>
    </section>
  );
}
