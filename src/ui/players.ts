/**
 * A seat's stored name carries the portrait in front: "~fox Ada". Names saved by
 * earlier versions began with an emoji, and are still understood.
 */
export const AVATARS = ['fox', 'panda', 'frog', 'owl', 'tiger', 'octopus', 'lion', 'monkey', 'wolf', 'unicorn', 'dragon', 'cat', 'penguin', 'robot', 'ghost'] as const;
export type AvatarId = (typeof AVATARS)[number];

const OLD = ['🦊', '🐼', '🐸', '🦉', '🐯', '🐙', '🦁', '🐵', '🐺', '🦄', '🐲', '😎'];

const isAvatar = (v: string): v is AvatarId => (AVATARS as readonly string[]).includes(v);

export const fullName = (avatar: AvatarId, name: string) => `~${avatar} ${name}`;

export function parseName(full: string): { avatar: AvatarId; name: string } {
  const space = full.indexOf(' ');
  const head = full.slice(0, space);
  const rest = full.slice(space + 1);
  if (space > 0) {
    if (head.startsWith('~') && isAvatar(head.slice(1))) return { avatar: head.slice(1) as AvatarId, name: rest };
    if (OLD.includes(head)) return { avatar: AVATARS[OLD.indexOf(head)], name: rest };
  }
  // No portrait given: pick one from the name, so it stays the same.
  const sum = [...full].reduce((n, c) => n + c.codePointAt(0)!, 0);
  return { avatar: AVATARS[sum % AVATARS.length], name: full };
}

export const plainName = (full: string) => parseName(full).name;

export function savedAvatar(): AvatarId {
  const saved = localStorage.getItem('b10-avatar') ?? '';
  if (isAvatar(saved)) return saved;
  const old = OLD.indexOf(saved);
  return old >= 0 ? AVATARS[old] : 'fox';
}
export const saveAvatar = (a: AvatarId) => localStorage.setItem('b10-avatar', a);

export const savedName = () => localStorage.getItem('b10-name') ?? '';
export const saveName = (name: string) => localStorage.setItem('b10-name', name);
