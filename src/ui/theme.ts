export const THEMES = [
  { id: 'midnight', name: 'Midnight', swatch: ['#12131c', '#7c6cff'] },
  { id: 'felt', name: 'Card table', swatch: ['#0d2b22', '#e8b04a'] },
  { id: 'ember', name: 'Ember', swatch: ['#1d1214', '#ff7a59'] },
  { id: 'daylight', name: 'Daylight', swatch: ['#f3efe6', '#3b5bdb'] },
] as const;
export type ThemeId = (typeof THEMES)[number]['id'];

export function savedTheme(): ThemeId {
  const saved = localStorage.getItem('b10-theme');
  return THEMES.find((t) => t.id === saved)?.id ?? 'midnight';
}

export function applyTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id;
  localStorage.setItem('b10-theme', id);
  const bg = THEMES.find((t) => t.id === id)!.swatch[0];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}
