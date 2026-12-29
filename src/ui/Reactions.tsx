import { useEffect, useRef, useState } from 'react';
import type { Backend } from '../net/backend';
import { paths } from '../net/room';
import { Icon } from './art/Icon';
import { plainName } from './players';
import { play } from './sounds';

const EMOJIS = ['👏', '🔥', '😮', '😂', '😭', '👍', '😠', '😡', '🤬', '😈', '👿', '🖕', '🤦', '🙅', '🤷', '🙄', '🤡', '💀'];
const FLOAT_MS = 2800;
const WAIT_MS = 1200;

/*
 * A reaction is written over the sender's own "online" mark, which everyone in the room
 * already follows. Any value there still counts as online.
 */
function parse(value: string): { e: string; t: number } | null {
  if (!value.startsWith('{')) return null;
  try {
    const { e, t } = JSON.parse(value) as { e: string; t: number };
    return EMOJIS.includes(e) ? { e, t } : null;
  } catch {
    return null;
  }
}

interface Float { key: string; emoji: string; who: string; left: number }

function Tray({ send }: { send: (emoji: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="react">
      {open && (
        <div className="react-tray" role="group" aria-label="React">
          {EMOJIS.map((e) => <button key={e} onClick={() => { send(e); setOpen(false); }} aria-label={`React ${e}`}>{e}</button>)}
        </div>
      )}
      <button className="round" aria-label="Reactions" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="smile" /></button>
    </div>
  );
}

export function useReactions(backend: Backend, code: string, online: Record<string, string>, seats: { id: string; name: string }[]) {
  const [floats, setFloats] = useState<Float[]>([]);
  const seen = useRef<Map<string, number> | null>(null);
  const sent = useRef(0);

  useEffect(() => {
    if (!Object.keys(online).length) return;
    // Whatever is there when we arrive is old news.
    const first = seen.current === null;
    const last = (seen.current ??= new Map());
    for (const [id, value] of Object.entries(online)) {
      const reaction = parse(value);
      if (!reaction || last.get(id) === reaction.t) continue;
      last.set(id, reaction.t);
      if (first) continue;
      const float = {
        key: `${id}-${reaction.t}`,
        emoji: reaction.e,
        who: id === backend.uid ? 'You' : plainName(seats.find((s) => s.id === id)?.name ?? ''),
        left: 12 + Math.random() * 64,
      };
      setFloats((all) => [...all, float]);
      play('pop');
      setTimeout(() => setFloats((all) => all.filter((f) => f.key !== float.key)), FLOAT_MS);
    }
  }, [online, seats, backend]);

  const react = (emoji: string) => {
    const now = Date.now();
    if (now - sent.current < WAIT_MS) return;
    sent.current = now;
    void backend.set(`${paths(code).online}/${backend.uid}`, JSON.stringify({ e: emoji, t: now }));
  };

  const bar = <Tray send={react} />;
  const layer = (
    <div className="floats" aria-live="polite">
      {floats.map((f) => (
        <div key={f.key} className="float" style={{ left: `${f.left}%` }}>
          <b>{f.emoji}</b>
          <span>{f.who}</span>
        </div>
      ))}
    </div>
  );
  return { bar, layer };
}
