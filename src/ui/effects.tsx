import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { calm } from './motion';

/** A big word that slaps onto the screen and gets out of the way by itself. */
export function Burst({ text, note, kind = '' }: { text: string; note?: string; kind?: 'caught' | 'out' | '' }) {
  return (
    <div className={`burst ${kind}`} role="status">
      <b>{text}</b>
      {note && <span>{note}</span>}
    </div>
  );
}

/** Shows something for `ms` each time `key` changes to a new, non-null value. */
export function useMoment(key: string | null, ms: number) {
  const [showing, setShowing] = useState<string | null>(null);
  useEffect(() => {
    if (key === null) return;
    setShowing(key);
    const id = setTimeout(() => setShowing(null), ms);
    return () => clearTimeout(id);
  }, [key, ms]);
  return showing !== null && showing === key;
}

/** Shrinks an element just enough to fit its parent's height, so the screen never scrolls. */
export function useFit(ref: RefObject<HTMLElement | null>) {
  const fit = () => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    el.style.zoom = '1';
    const need = el.offsetHeight;
    if (need > box.clientHeight) el.style.zoom = String(box.clientHeight / need);
  };
  // Every redraw can add a line, and turning the phone changes the room there is.
  useLayoutEffect(fit);
  useEffect(() => {
    const box = ref.current?.parentElement;
    if (!box) return;
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    void document.fonts.ready.then(fit);
    return () => watch.disconnect();
  }, []);
}

/** A number that rolls up to its value when it first appears. */
export function CountUp({ to }: { to: number }) {
  const [value, setValue] = useState(() => (calm() ? to : 0));
  const from = useRef(value);
  useEffect(() => {
    if (calm()) return setValue(to);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = Math.min(1, (now - start) / 600);
      setValue(Math.round(from.current + (to - from.current) * part));
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <>{value}</>;
}
