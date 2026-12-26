/**
 * The game is laid out for a phone, so on a tablet the whole page is zoomed up. CSS zoom
 * is used because tablet browsers can ignore the viewport setting, as in "Desktop site" mode.
 * CSS reads the factor from --z, and anything measuring the screen has to divide by it.
 */
const WIDTH = 440;
/** Height the table needs, so a tablet on its side doesn't have to scroll. */
const HEIGHT = 660;
const MOST = 2.2;

export let zoom = 1;

function fit() {
  const tablet = navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height, innerWidth) >= 600;
  zoom = tablet ? Math.round(Math.max(1, Math.min(innerWidth / WIDTH, innerHeight / HEIGHT, MOST)) * 100) / 100 : 1;
  const root = document.documentElement;
  root.style.zoom = zoom === 1 ? '' : String(zoom);
  root.style.setProperty('--z', String(zoom));
}

export function fitTablet() {
  let width = innerWidth;
  fit();
  addEventListener('resize', () => {
    // The keyboard opening only changes the height; don't shrink the page under someone typing.
    if (innerWidth === width && document.activeElement instanceof HTMLInputElement) return;
    width = innerWidth;
    fit();
  });
}

/** What the device reports, shown under About to help when the size looks wrong. */
export const screenReport = () =>
  `Screen ${screen.width}×${screen.height} · window ${innerWidth}×${innerHeight} · touch ${navigator.maxTouchPoints} · zoom ${zoom}`;
