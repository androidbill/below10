import { useState } from 'react';
import { Icon } from './art/Icon';
import { levelFor, progress } from './progress';
import { play } from './sounds';
import { BACKS, FELTS, applyBack, applyFelt, backImage, savedBack, savedFelt } from './theme';

/** Choosing the table and the card back. Locked ones say what level opens them. */
export function Looks() {
  const [{ level }] = useState(() => levelFor(progress().xp));
  const [felt, setFelt] = useState(savedFelt);
  const [back, setBack] = useState(savedBack);
  return (
    <>
      <p className="eyebrow">Card backs</p>
      <div className="swatches">
        {BACKS.map((b) => {
          const locked = level < b.level;
          return (
            <button key={b.id} className={`swatch${b.id === back ? ' on' : ''}`} disabled={locked} aria-pressed={b.id === back}
              onClick={() => { play('select'); applyBack(b.id); setBack(b.id); }}>
              <i className="card" style={{ background: `${backImage(b)} center / cover` }}>{locked && <Icon name="lock" />}</i>
              <span>{locked ? `Level ${b.level}` : b.name}</span>
            </button>
          );
        })}
      </div>
      <p className="eyebrow">Table felt</p>
      <div className="swatches">
        {FELTS.map((f) => {
          const locked = level < f.level;
          return (
            <button key={f.id} className={`swatch${f.id === felt ? ' on' : ''}`} disabled={locked} aria-pressed={f.id === felt}
              onClick={() => { play('select'); applyFelt(f.id, true); setFelt(f.id); }}>
              <i className="felt-chip" style={{ background: `radial-gradient(circle at 50% 35%, ${f.light}, ${f.dark})` }}>{locked && <Icon name="lock" />}</i>
              <span>{locked ? `Level ${f.level}` : f.name}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
