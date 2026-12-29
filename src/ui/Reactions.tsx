import { useEffect, useRef, useState } from 'react';
import type { Backend } from '../net/backend';
import { paths } from '../net/room';
import { Icon } from './art/Icon';
import { calm } from './motion';
import { recordHit } from './night';
import { plainName } from './players';
import { play } from './sounds';

const EMOJIS = ['👏', '🔥', '😮', '😂', '😭', '👍', '😠', '😡', '🤬', '😈', '👿', '🖕', '🤦', '🙅', '🤷', '🙄', '🤡', '💀'];
/** Things to fling at one player. */
export const THROWS = ['🍅', '🥚', '💩', '👟', '🎉', '🌹'];
const FLOAT_MS = 2800;
const WAIT_MS = 1200;

interface Reaction { e: string; t: number; to?: string }

/*
 * A reaction is written over the sender's own "online" mark, which everyone in the room
 * already follows. Any value there still counts as online.
 */
function parse(value: string): Reaction | null {
  if (!value.startsWith('{')) return null;
  try {
    const { e, t, to } = JSON.parse(value) as Reaction;
    return (to ? THROWS : EMOJIS).includes(e) ? { e, t, to } : null;
  } catch {
    return null;
  }
}

/** Arcs from one seat to another and splats. False if either isn't on screen. */
function fling(emoji: string, from: string, to: string) {
  const a = document.querySelector(`[data-origin="seat-${from}"]`)?.getBoundingClientRect();
  const target = document.querySelector(`[data-origin="seat-${to}"]`);
  const b = target?.getBoundingClientRect();
  if (!a || !b || calm()) return false;
  const thing = document.createElement('span');
  thing.className = 'thrown';
  thing.setAttribute('aria-hidden', 'true');
  thing.textContent = emoji;
  Object.assign(thing.style, { left: `${a.left + a.width / 2}px`, top: `${a.top + a.height / 3}px` });
  document.body.append(thing);
  const dx = b.left + b.width / 2 - a.left - a.width / 2;
  const dy = b.top + b.height / 3 - a.top - a.height / 3;
  const at = (x: number, y: number, scale: number, turn: number, opacity = 1, offset?: number) =>
    ({ transform: `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale}) rotate(${turn}deg)`, opacity, offset });
  thing.animate(
    [at(0, 0, 0.8, 0), at(dx / 2, dy / 2 - 90, 1.5, 220, 1, 0.3), at(dx, dy, 1.1, 540, 1, 0.55), at(dx, dy, 2.4, 540, 1, 0.65), at(dx, dy + 24, 2, 540, 0)],
    { duration: 1400, easing: 'ease-in-out', fill: 'both' },
  ).onfinish = () => thing.remove();
  setTimeout(() => {
    play('pop');
    target!.animate([0, -9, 8, -6, 4, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 420, composite: 'add' });
  }, 770);
  return true;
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

export function useReactions(backend: Backend, code: string, online: Record<string, string>, seats: { id: string; name: string; bot?: boolean }[]) {
  const [floats, setFloats] = useState<Float[]>([]);
  const seen = useRef<Map<string, number> | null>(null);
  const sent = useRef(0);

  useEffect(() => {
    if (!Object.keys(online).length) return;
    // Whatever is there when we arrive is old news.
    const first = seen.current === null;
    const last = (seen.current ??= new Map());
    const nameOf = (id: string) => (id === backend.uid ? 'You' : plainName(seats.find((s) => s.id === id)?.name ?? ''));
    for (const [id, value] of Object.entries(online)) {
      const reaction = parse(value);
      if (!reaction || last.get(id) === reaction.t) continue;
      last.set(id, reaction.t);
      if (first) continue;
      if (reaction.to) {
        const target = seats.find((s) => s.id === reaction.to);
        if (target) recordHit(code, `${id}-${reaction.t}`, plainName(target.name));
        if (fling(reaction.e, id, reaction.to)) continue;
      }
      const float = {
        key: `${id}-${reaction.t}`,
        emoji: reaction.e,
        who: reaction.to ? `${nameOf(id)} → ${nameOf(reaction.to)}` : nameOf(id),
        left: 12 + Math.random() * 64,
      };
      setFloats((all) => [...all, float]);
      play('pop');
      setTimeout(() => setFloats((all) => all.filter((f) => f.key !== float.key)), FLOAT_MS);
    }
  }, [online, seats, backend, code]);

  const write = (id: string, value: Reaction) => void backend.set(`${paths(code).online}/${id}`, JSON.stringify(value));
  const react = (e: string, to?: string) => {
    const now = Date.now();
    if (now - sent.current < WAIT_MS) return;
    sent.current = now;
    write(backend.uid, to ? { e, t: now, to } : { e, t: now });
    // Bots don't take it lying down. Only a bot game's own device may speak for them.
    if (to && seats.find((s) => s.id === to)?.bot && seats.filter((s) => !s.bot).length === 1) {
      setTimeout(() => write(to, { e: ['😡', '🤬', '🙄', '😭'][now % 4], t: Date.now() }), 1500);
    }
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
  return { bar, layer, throwAt: (to: string, emoji: string) => react(emoji, to) };
}
