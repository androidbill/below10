import { useState } from 'react';
import { isRude } from '../net/names';
import { plainName } from './players';
import { Sheet } from './Sheet';

/** The room's creator giving a player another name. Saving it empty goes back to their own. */
export function Rename({ name, onSave, onClose }: { name: string; onSave: (name: string) => void; onClose: () => void }) {
  const [text, setText] = useState(plainName(name));
  const rude = isRude(text);
  const save = () => {
    if (rude) return;
    onSave(text.trim());
    onClose();
  };
  return (
    <Sheet title="Rename player" onClose={onClose} className="confirm">
      <input className="rename" value={text} maxLength={16} autoFocus aria-label="New name" placeholder="Their own name" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') save(); }} />
      {rude && <p className="error centre">Pick a friendlier name.</p>}
      <button className="btn gold" disabled={rude} onClick={save}>Save</button>
    </Sheet>
  );
}
