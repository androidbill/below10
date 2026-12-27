/** Our own suit shapes, drawn on a 100×100 box, so cards look the same on every phone. */
export const SUIT_PATHS = [
  // Spade
  'M50 4C38 24 8 38 8 62c0 13 10 22 22 22 7 0 13-3 17-9-1 10-5 16-12 21h30c-7-5-11-11-12-21 4 6 10 9 17 9 12 0 22-9 22-22C92 38 62 24 50 4Z',
  // Heart
  'M50 94C42 82 6 60 6 33 6 18 17 8 30 8c9 0 16 5 20 13 4-8 11-13 20-13 13 0 24 10 24 25 0 27-36 49-44 61Z',
  // Diamond
  'M50 3C60 20 72 36 88 50 72 64 60 80 50 97 40 80 28 64 12 50 28 36 40 20 50 3Z',
  // Club
  'M50 5c-12 0-21 9-21 21 0 5 2 9 4 12-3-1-5-2-8-2C13 36 5 45 5 57s9 21 21 21c9 0 16-4 20-11 0 13-4 22-12 29h32c-8-7-12-16-12-29 4 7 11 11 20 11 12 0 21-9 21-21s-8-21-20-21c-3 0-5 1-8 2 2-3 4-7 4-12 0-12-9-21-21-21Z',
];

export function Suit({ suit, x = 0, y = 0, size = 100, flip = false, fill = 'currentColor' }: {
  suit: number; x?: number; y?: number; size?: number; flip?: boolean; fill?: string;
}) {
  // x and y are the centre.
  const s = size / 100;
  return <path d={SUIT_PATHS[suit]} fill={fill} transform={`translate(${x} ${y}) scale(${flip ? -s : s}) translate(-50 -50)`} />;
}

export function SuitIcon({ suit, className }: { suit: number; className?: string }) {
  return <svg viewBox="0 0 100 100" className={className} aria-hidden="true"><path d={SUIT_PATHS[suit]} fill="currentColor" /></svg>;
}
