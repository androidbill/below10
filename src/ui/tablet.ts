/**
 * The game is laid out for a phone. On a tablet, ask the browser to lay the page out
 * narrower and blow it up to fill the screen, so cards, text and buttons all grow together.
 */
const WIDTH = 440;
/** Height the table needs, so a tablet on its side doesn't have to scroll. */
const HEIGHT = 660;
const MOST = 1.75;

function fit() {
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  // iPads report the upright size whichever way they are held, so sort it out here.
  const short = Math.min(screen.width, screen.height);
  const long = Math.max(screen.width, screen.height);
  const sideways = matchMedia('(orientation: landscape)').matches;
  const [wide, tall] = sideways ? [long, short] : [short, long];
  const tablet = short >= 600 && matchMedia('(pointer: coarse)').matches;
  const scale = tablet ? Math.max(1, Math.min(wide / WIDTH, tall / HEIGHT, MOST)) : 1;
  const content = scale > 1
    ? `width=${Math.round(wide / scale)}, initial-scale=${scale.toFixed(3)}, viewport-fit=cover`
    : 'width=device-width, initial-scale=1, viewport-fit=cover';
  if (meta.getAttribute('content') !== content) meta.setAttribute('content', content);
}

export function fitTablet() {
  fit();
  matchMedia('(orientation: landscape)').addEventListener('change', fit);
  addEventListener('resize', fit);
}
