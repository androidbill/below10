export const AVATARS = ['🦊', '🐼', '🐸', '🦉', '🐯', '🐙', '🦁', '🐵', '🐺', '🦄', '🐲', '😎'];

export const savedAvatar = () => {
  const saved = localStorage.getItem('b10-avatar');
  return saved && AVATARS.includes(saved) ? saved : AVATARS[0];
};
export const saveAvatar = (a: string) => localStorage.setItem('b10-avatar', a);
