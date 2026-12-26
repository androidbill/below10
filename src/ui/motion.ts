import { type RefObject, useLayoutEffect, useRef } from 'react';

import { zoom } from './tablet';

const EASE = 'cubic-bezier(.3,.8,.3,1)';
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Where the layout puts an element, ignoring any lift or slide it is in the middle of.
const spot = (el: Element) => {
  let x = 0;
  let y = 0;
  for (let node = el as HTMLElement | null; node; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
};

/**
 * Slides every `[data-card]` from where it was to where it is now. A card that
 * wasn't on screen flies in from the `[data-origin]` named by `originOf`.
 */
export function useCardMotion(root: RefObject<HTMLElement | null>, originOf: (el: HTMLElement) => string | null, dealing = false) {
  const seen = useRef(new Map<string, { x: number; y: number; pass: number }>());
  const pass = useRef(0);

  useLayoutEffect(() => {
    const table = root.current;
    if (!table) return;
    const now = ++pass.current;
    const next: [string, { x: number; y: number; pass: number }][] = [];
    let dealt = 0;
    table.querySelectorAll<HTMLElement>('[data-card]').forEach((el) => {
      const key = el.dataset.card!;
      const to = spot(el);
      next.push([key, { ...to, pass: now }]);
      if (calm()) return;

      const old = seen.current.get(key);
      let from: { x: number; y: number } | undefined = old && now - old.pass <= 2 ? old : undefined;
      let arriving = false;
      if (!from) {
        const name = originOf(el);
        const origin = name ? table.querySelector(`[data-origin="${name}"]`) : null;
        if (origin) { from = spot(origin); arriving = true; }
      }
      if (!from || Math.hypot(from.x - to.x, from.y - to.y) < 3) return;

      // Only a card that is really going somewhere interrupts what it was doing.
      el.getAnimations().forEach((a) => a.id === 'move' && a.cancel());
      // Raised while it travels, so it passes over its neighbours.
      el.style.zIndex = '5';
      // `translate` and `rotate` add to the lift that a selected card already has.
      const move = el.animate(
        [
          { translate: `${from.x - to.x}px ${from.y - to.y}px`, rotate: arriving ? 'y 90deg' : '0deg' },
          { translate: '0px 0px', rotate: arriving ? 'y 0deg' : '0deg' },
        ],
        { duration: arriving ? 380 : 280, easing: EASE, delay: arriving ? (dealing ? 620 + dealt++ * 130 : dealt++ * 60) : 0, fill: 'backwards' },
      );
      move.id = 'move';
      move.onfinish = () => { el.style.zIndex = ''; };
    });
    for (const [key, value] of next) seen.current.set(key, value);
  });
}

/** Sends a face-down (or copied) card from one place to another, for moves into hidden hands. */
export function flyGhost(from: Element | null, to: Element | null, face: Element | null, delay = 0) {
  if (!from || !to || calm()) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const ghost = (face ?? from).cloneNode(true) as HTMLElement;
  ghost.removeAttribute('data-card');
  ghost.removeAttribute('data-origin');
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, { position: 'fixed', left: `${a.left / zoom}px`, top: `${a.top / zoom}px`, margin: '0', zIndex: '6', pointerEvents: 'none' });
  document.body.append(ghost);
  ghost.animate(
    [
      { translate: '0px 0px', scale: 1, opacity: 1 },
      { translate: `${(b.left + b.width / 2 - a.left - a.width / 2) / zoom}px ${(b.top + b.height / 2 - a.top - a.height / 2) / zoom}px`, scale: 0.45, opacity: 0.3 },
    ],
    { duration: 420, easing: EASE, delay, fill: 'both' },
  ).onfinish = () => ghost.remove();
}
