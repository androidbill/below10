import { useState } from 'react';
import { Icon } from './art/Icon';
import { Avatar } from './art/Avatar';
import { CardView } from './CardView';
import { cheer } from './fx';
import { levelFor, progress, unlockHint } from './progress';
import { play } from './sounds';
import { BACKS, CHEERS, EARNED, FACES, FELTS, applyBack, applyFace, applyFelt, backImage, saveCheer, savedBack, savedCheer, savedFace, savedFelt, unlocked } from './theme';
import type { AvatarId } from './players';

/** Choosing the table and the card back. Locked ones say what level opens them. */
export function Looks() {
  const [{ level }] = useState(() => levelFor(progress().xp));
  const [felt, setFelt] = useState(savedFelt);
  const [back, setBack] = useState(savedBack);
  const [face, setFace] = useState(savedFace);
  const [win, setWin] = useState(savedCheer);
  return (
    <>
      <p className="eyebrow">Card faces</p>
      <div className="swatches">
        {FACES.map((f) => {
          const locked = !unlocked(f.unlock);
          return (
            <button key={f.id} className={`swatch${f.id === face ? ' on' : ''}`} disabled={locked} aria-pressed={f.id === face}
              onClick={() => { play('select'); applyFace(f.id); setFace(f.id); }}>
              <i data-face={f.id} className="face-sample"><CardView card={11 + 13} /></i>
              <span>{locked ? unlockHint(f.unlock) : f.name}</span>
            </button>
          );
        })}
      </div>
      <p className="eyebrow">Victory effect</p>
      <div className="swatches">
        {CHEERS.map((c) => {
          const locked = !unlocked(c.unlock);
          return (
            <button key={c.id} className={`swatch${c.id === win ? ' on' : ''}`} disabled={locked} aria-pressed={c.id === win}
              onClick={() => { play('select'); saveCheer(c.id); setWin(c.id); cheer(c.id, 90); }}>
              <i className="felt-chip cheer-chip">{locked ? <Icon name="lock" /> : { confetti: '🎉', suits: '♠', coins: '🪙', fireworks: '🎆' }[c.id]}</i>
              <span>{locked ? unlockHint(c.unlock) : c.name}</span>
            </button>
          );
        })}
      </div>
      <p className="eyebrow">Characters to earn</p>
      <div className="swatches">
        {(Object.keys(EARNED) as AvatarId[]).map((id) => (
          <span key={id} className={`swatch earned${unlocked(EARNED[id]!) ? '' : ' locked'}`}>
            <Avatar id={id} />
            <span>{unlocked(EARNED[id]!) ? 'Yours' : unlockHint(EARNED[id]!)}</span>
          </span>
        ))}
      </div>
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
