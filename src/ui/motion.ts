import { type RefObject, useLayoutEffect, useRef } from 'react';

const EASE = 'cubic-bezier(.22,.9,.28,1)';
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The middle of where an element is now, and its unrotated width. */
const spot = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: el.offsetWidth };
};

/**
 * Slides every `[data-card]` from where it was to where it is now. A card that
 * wasn't on screen flies in from the `[data-origin]` named by `originOf`.
 */
export function useCardMotion(root: RefObject<HTMLElement | null>, originOf: (el: HTMLElement) => string | null, dealing = false) {
  const seen = useRef(new Map<string, { x: number; y: number; w: number; pass: number }>());
  const pass = useRef(0);

  useLayoutEffect(() => {
    const table = root.current;
    if (!table) return;
    const now = ++pass.current;
    let dealt = 0;
    table.querySelectorAll<HTMLElement>('[data-card]').forEach((el) => {
      const key = el.dataset.card!;
      // Measured without whatever it is doing, so a slide in progress doesn't count.
      const running = el.getAnimations().filter((a) => a.id === 'move');
      const mid = running.length ? spot(el) : null;
      running.forEach((a) => a.cancel());
      // A cancelled slide never finishes, so it can't take this off itself; left on, the card stays above its neighbours.
      el.classList.remove('moving');
      const to = spot(el);
      const old = seen.current.get(key);
      seen.current.set(key, { ...to, pass: now });
      if (calm()) return;

      let from: { x: number; y: number; w: number } | undefined = mid ?? (old && now - old.pass <= 2 ? old : undefined);
      let arriving = false;
      if (!from) {
        const name = originOf(el);
        const origin = name ? table.querySelector<HTMLElement>(`[data-origin="${name}"]`) : null;
        if (origin) { from = spot(origin); arriving = true; }
      }
      if (!from || (Math.hypot(from.x - to.x, from.y - to.y) < 6 && !arriving)) return;

      el.classList.add('moving');
      // `translate`, `scale` and `rotate` sit on top of the transform that fans the hand.
      const move = el.animate(
        [
          { translate: `${from.x - to.x}px ${from.y - to.y}px`, scale: Math.max(0.35, Math.min(1.6, from.w / to.w)), rotate: arriving ? 'y 90deg' : '0deg' },
          { translate: '0px 0px', scale: 1, rotate: arriving ? 'y 0deg' : '0deg' },
        ],
        { duration: arriving ? 440 : 320, easing: EASE, delay: arriving ? (dealing ? 650 + dealt++ * 110 : dealt++ * 60) : 0, fill: 'backwards' },
      );
      move.id = 'move';
      move.onfinish = () => el.classList.remove('moving');
    });
  });
}

/** Sends a face-down card from one place to another, for moves into hidden hands. */
export function flyBack(from: Element | null, to: Element | null, delay = 0) {
  if (!from || !to || calm()) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const ghost = document.createElement('span');
  ghost.className = 'card back ghost';
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.append(ghost);
  const dx = b.left + b.width / 2 - a.left - a.width / 2;
  const dy = b.top + b.height / 2 - a.top - a.height / 2;
  ghost.animate(
    [
      { translate: '0px 0px', scale: 1, rotate: '0deg', opacity: 1 },
      { translate: `${dx * 0.5}px ${dy * 0.5 - 30}px`, scale: 0.85, rotate: '14deg', opacity: 1, offset: 0.55 },
      { translate: `${dx}px ${dy}px`, scale: 0.4, rotate: '0deg', opacity: 0.2 },
    ],
    { duration: 480, easing: EASE, delay, fill: 'both' },
  ).onfinish = () => ghost.remove();
}
