/** Table felts, card backs and faces, win effects and characters, and what opens each. */
import { SUIT_PATHS } from './art/suits';
import { bestRun, STAGES } from './gauntlet';
import type { AvatarId } from './players';
import { type Unlock, isUnlocked, progress } from './progress';

export interface Choice { id: string; name: string; unlock: Unlock }

export const FACES: Choice[] = [
  { id: 'classic', name: 'Classic', unlock: { level: 1 } },
  { id: 'parchment', name: 'Parchment', unlock: { level: 4 } },
  { id: 'midnight', name: 'Midnight', unlock: { dailyWins: 1 } },
  { id: 'gilded', name: 'Gilded', unlock: { gauntlet: true } },
];
export const CHEERS: Choice[] = [
  { id: 'confetti', name: 'Confetti', unlock: { level: 1 } },
  { id: 'suits', name: 'Suit storm', unlock: { streak: 3 } },
  { id: 'coins', name: 'Gold rush', unlock: { level: 5 } },
  { id: 'fireworks', name: 'Fireworks', unlock: { bosses: true } },
];
/** Characters that have to be earned. The rest are open to everyone. */
export const EARNED: Partial<Record<AvatarId, Unlock>> = { penguin: { streak: 7 }, robot: { bosses: true }, ghost: { gauntlet: true } };

export const unlocked = (u: Unlock) => isUnlocked(u, progress(), bestRun() >= STAGES.length);

const saved = (key: string, list: Choice[]) => list.find((c) => c.id === localStorage.getItem(key))?.id ?? list[0].id;
export const savedFace = () => saved('b10-face', FACES);
export const savedCheer = () => saved('b10-cheer', CHEERS);
export function applyFace(id: string) {
  document.documentElement.dataset.face = id;
  localStorage.setItem('b10-face', id);
}
export const saveCheer = (id: string) => localStorage.setItem('b10-cheer', id);

export interface Felt { id: string; name: string; level: number; light: string; base: string; dark: string; room: string; accent: string }

const felt = (id: string, name: string, level: number, light: string, base: string, dark: string, room: string, accent = '#e9c46a'): Felt =>
  ({ id, name, level, light, base, dark, room, accent });

export const FELTS: Felt[] = [
  felt('emerald', 'Emerald', 1, '#1f8a62', '#0f5c42', '#063526', '#07140f'),
  felt('sapphire', 'Sapphire', 1, '#2467a8', '#113f70', '#072343', '#070e1a'),
  felt('crimson', 'Crimson', 1, '#a02c47', '#6e1830', '#3d0a19', '#15070b'),
  felt('walnut', 'Walnut', 3, '#7a5234', '#50331f', '#2b1a0f', '#110b07'),
  felt('indigo', 'Indigo', 5, '#4a48a8', '#2c2a70', '#161540', '#0a0a18'),
  felt('bordeaux', 'Bordeaux', 7, '#7d2f62', '#531b41', '#2c0d23', '#12060f'),
  felt('amethyst', 'Amethyst', 9, '#6d3fb0', '#452478', '#241043', '#0e0719'),
  felt('obsidian', 'Obsidian', 12, '#343a46', '#1d212a', '#0c0e12', '#050507'),
];

export interface Back { id: string; name: string; level: number; from: string; to: string; line: string; motif: 'lattice' | 'sun' | 'suits' | 'waves' | 'star' | 'scales' | 'crown' | 'rings' }

export const BACKS: Back[] = [
  { id: 'regal', name: 'Regal', level: 1, from: '#1b2a57', to: '#0b1230', line: '#e9c46a', motif: 'lattice' },
  { id: 'rouge', name: 'Rouge', level: 1, from: '#9c2441', to: '#4a0c1d', line: '#f6d98a', motif: 'suits' },
  { id: 'jade', name: 'Jade', level: 2, from: '#127259', to: '#06352a', line: '#d8efc8', motif: 'scales' },
  { id: 'tide', name: 'Tide', level: 4, from: '#1673a3', to: '#08324f', line: '#c7ecff', motif: 'waves' },
  { id: 'deco', name: 'Sunburst', level: 6, from: '#2b2b33', to: '#0d0d12', line: '#f0c55a', motif: 'sun' },
  { id: 'nova', name: 'Nova', level: 8, from: '#5b2a9e', to: '#210b45', line: '#ffd6f5', motif: 'star' },
  { id: 'halo', name: 'Halo', level: 10, from: '#e7e2d4', to: '#c3bba6', line: '#7a5b17', motif: 'rings' },
  { id: 'crown', name: 'Crown', level: 14, from: '#c79a2e', to: '#6f4c08', line: '#fff3c4', motif: 'crown' },
];

function motif(b: Back): string {
  const s = `stroke='${b.line}' fill='none'`;
  switch (b.motif) {
    case 'lattice':
      return `<path ${s} stroke-width='.7' opacity='.55' d='${Array.from({ length: 24 }, (_, i) => `M${i * 12 - 140} 0l140 140M${i * 12} 0l-140 140`).join('')}'/>`;
    case 'sun':
      return Array.from({ length: 36 }, (_, i) => `<path ${s} stroke-width='${i % 2 ? 0.6 : 1.4}' opacity='.65' d='M50 70V0' transform='rotate(${i * 10} 50 70)'/>`).join('');
    case 'suits':
      return Array.from({ length: 30 }, (_, i) => {
        const col = i % 5, row = Math.floor(i / 5);
        return `<path fill='${b.line}' opacity='.28' d='${SUIT_PATHS[(col + row) % 4]}' transform='translate(${col * 20 + 4} ${row * 23 + 5}) scale(.12)'/>`;
      }).join('');
    case 'waves':
      return Array.from({ length: 15 }, (_, i) => `<path ${s} stroke-width='1.2' opacity='.55' d='M0 ${i * 10}q12.5 -9 25 0t25 0t25 0t25 0'/>`).join('');
    case 'star':
      return Array.from({ length: 12 }, (_, i) => `<path ${s} stroke-width='.8' opacity='.6' d='M50 70L44 40L50 8L56 40Z' transform='rotate(${i * 30} 50 70)'/>`).join('');
    case 'scales':
      return Array.from({ length: 80 }, (_, i) => {
        const col = i % 6, row = Math.floor(i / 6);
        return `<circle ${s} stroke-width='.8' opacity='.45' cx='${col * 20 + (row % 2) * 10}' cy='${row * 11}' r='10'/>`;
      }).join('');
    case 'rings':
      return Array.from({ length: 9 }, (_, i) => `<circle ${s} stroke-width='.9' opacity='.6' cx='50' cy='70' r='${i * 8 + 8}'/>`).join('');
    case 'crown':
      return `<path ${s} stroke-width='.7' opacity='.45' d='${Array.from({ length: 20 }, (_, i) => `M0 ${i * 9 - 30}l50 30 50-30`).join('')}'/>`;
  }
}

export function backImage(b: Back): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 140' preserveAspectRatio='none'>`
    + `<defs><radialGradient id='g' cx='50%' cy='40%' r='75%'><stop offset='0' stop-color='${b.from}'/><stop offset='1' stop-color='${b.to}'/></radialGradient>`
    + `<clipPath id='c'><rect x='7' y='7' width='86' height='126' rx='5'/></clipPath></defs>`
    + `<rect width='100' height='140' fill='url(#g)'/><g clip-path='url(#c)'>${motif(b)}</g>`
    + `<rect x='7' y='7' width='86' height='126' rx='5' fill='none' stroke='${b.line}' stroke-width='1.6'/>`
    + `<rect x='10' y='10' width='80' height='120' rx='3' fill='none' stroke='${b.line}' stroke-width='.5'/>`
    + `<g transform='translate(50 70)'><path d='M0 -23L20 0L0 23L-20 0Z' fill='${b.to}' stroke='${b.line}' stroke-width='1.6'/>`
    + `<text y='6' text-anchor='middle' font-family='Georgia,serif' font-weight='700' font-size='17' fill='${b.line}'>10</text></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const findFelt = (id: string | null) => FELTS.find((f) => f.id === id) ?? FELTS[0];
export const findBack = (id: string | null) => BACKS.find((b) => b.id === id) ?? BACKS[0];
export const savedFelt = () => findFelt(localStorage.getItem('b10-felt')).id;
export const savedBack = () => findBack(localStorage.getItem('b10-back')).id;

/** Colours the room. `save` is off when a venue lends its own felt for the evening. */
export function applyFelt(id: string, save = false) {
  const f = findFelt(id);
  const style = document.documentElement.style;
  for (const [name, value] of Object.entries({ '--felt-light': f.light, '--felt': f.base, '--felt-dark': f.dark, '--room': f.room })) style.setProperty(name, value);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', f.room);
  if (save) localStorage.setItem('b10-felt', f.id);
}

export function applyBack(id: string) {
  const b = findBack(id);
  document.documentElement.style.setProperty('--back', backImage(b));
  localStorage.setItem('b10-back', b.id);
}
