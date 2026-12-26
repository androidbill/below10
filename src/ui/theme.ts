type Mode = 'dark' | 'light';

// id, name, then: background, panel, border, text, quiet text, accent, text on the accent.
const make = (id: string, name: string, mode: Mode, bg: string, panel: string, line: string, text: string, muted: string, accent: string, onAccent: string) =>
  ({ id, name, mode, bg, panel, line, text, muted, accent, onAccent });

export const THEMES = [
  make('midnight', 'Midnight', 'dark', '#12131c', '#1d1f2d', '#353850', '#f1f0f7', '#9b9db5', '#7c6cff', '#ffffff'),
  make('felt', 'Card table', 'dark', '#0d2b22', '#143a2f', '#2d5c4c', '#f2f4ea', '#a6bfb2', '#e8b04a', '#23180a'),
  make('ember', 'Ember', 'dark', '#1d1214', '#2c1b1e', '#52343a', '#fbeee9', '#c0a09b', '#ff7a59', '#2a0f08'),
  make('goldrush', 'Goldrush', 'dark', '#17130a', '#252011', '#4d421c', '#fff6d6', '#c3b27c', '#ffcc1f', '#241b00'),
  make('crimson', 'Crimson Pulse', 'dark', '#16090c', '#261015', '#521f2a', '#ffecef', '#c6939c', '#ff2e4d', '#ffffff'),
  make('ocean', 'Deep Ocean', 'dark', '#071722', '#0e2535', '#1f4761', '#e8f6fc', '#8fb3c7', '#22c3e6', '#032530'),
  make('neon', 'Neon Night', 'dark', '#0b0814', '#171128', '#3a2a5c', '#f7efff', '#ab9ac8', '#ff3fd0', '#24001c'),
  make('emerald', 'Emerald City', 'dark', '#06140e', '#0d2418', '#1f4a32', '#e9fbf1', '#8fbba3', '#2ee58a', '#022814'),
  make('royal', 'Royal Purple', 'dark', '#130a20', '#211336', '#432a66', '#f4eeff', '#b3a0d1', '#b47cff', '#1c0838'),
  make('steel', 'Steel', 'dark', '#101214', '#1b1f23', '#363d44', '#eef1f4', '#98a3ad', '#a9bccd', '#101820'),

  make('daylight', 'Daylight', 'light', '#f3efe6', '#ffffff', '#cfc8b8', '#232433', '#6a6b7c', '#3b5bdb', '#ffffff'),
  make('sunshine', 'Sunshine', 'light', '#fff7d1', '#fffdf0', '#e8d27a', '#2f2705', '#7a6a22', '#f2b600', '#2b2000'),
  make('rose', 'Crimson Light', 'light', '#fff0f1', '#ffffff', '#f0c2c8', '#3a0d14', '#8d505a', '#d10f33', '#ffffff'),
  make('sky', 'Blue Sky', 'light', '#e8f5ff', '#ffffff', '#b6d8f2', '#0d2438', '#4d6d88', '#0b74d1', '#ffffff'),
  make('mint', 'Fresh Mint', 'light', '#e9faf1', '#ffffff', '#b4e2c8', '#0d2e1e', '#47705b', '#0d8a53', '#ffffff'),
  make('lavender', 'Lavender', 'light', '#f3eefd', '#ffffff', '#d4c5f1', '#241542', '#6a5a8c', '#7a42d6', '#ffffff'),
  make('peach', 'Peach', 'light', '#fff1e8', '#ffffff', '#f3cdb5', '#3b1c0b', '#8b604a', '#d9560f', '#ffffff'),
  make('paper', 'Newsprint', 'light', '#f4f4f2', '#ffffff', '#c9c9c4', '#161616', '#62625e', '#222222', '#ffffff'),
];
export type ThemeId = string;

export const CARD_BACKS = [
  { id: 'stripes', name: 'Stripes' },
  { id: 'checks', name: 'Checks' },
  { id: 'dots', name: 'Polka dots' },
  { id: 'diamonds', name: 'Diamonds' },
  { id: 'waves', name: 'Zigzag' },
  { id: 'rings', name: 'Rings' },
  { id: 'sunburst', name: 'Sunburst' },
  { id: 'plaid', name: 'Plaid' },
  { id: 'fade', name: 'Fade' },
];

const DEFAULT = 'ocean';
const find = (id: string) => THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === DEFAULT)!;

export function savedTheme(): ThemeId {
  const picked = localStorage.getItem('b10-picked');
  if (picked) return find(picked).id;
  // Older versions saved the theme on every start, so a saved Midnight was never necessarily picked.
  const old = localStorage.getItem('b10-theme');
  return find(old && old !== 'midnight' ? old : DEFAULT).id;
}

/** Remembers a theme somebody chose, as opposed to the one they were given. */
export const pickTheme = (id: ThemeId) => { localStorage.setItem('b10-picked', id); applyTheme(id); };

export function applyTheme(id: ThemeId) {
  const t = find(id);
  const root = document.documentElement;
  const vars = {
    '--bg': t.bg, '--panel': t.panel, '--line': t.line, '--text': t.text, '--muted': t.muted,
    '--accent': t.accent, '--on-accent': t.onAccent, '--card': t.mode === 'light' ? '#fffdf8' : '#f8f6ef',
  };
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  root.dataset.theme = t.id;
  root.dataset.mode = t.mode;
  root.style.colorScheme = t.mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg);
}

export const savedBack = () => CARD_BACKS.find((b) => b.id === localStorage.getItem('b10-back'))?.id ?? 'stripes';

export function applyBack(id: string) {
  document.documentElement.dataset.back = id;
  localStorage.setItem('b10-back', id);
}
