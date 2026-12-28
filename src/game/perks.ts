/** Advantages a player (or a boss) can sit down with. Only bot games use them. */
export const PERKS = {
  reach: { name: 'Long reach', icon: '📏', note: 'Declare at 12 or less instead of 9' },
  armor: { name: 'Thick skin', icon: '🛡️', note: 'Getting caught costs you half' },
  cushion: { name: 'Cushion', icon: '🛋️', note: 'You can go 15 points further before you are out' },
  headstart: { name: 'Head start', icon: '🏁', note: 'Opponents begin each game on 10 points' },
  swap: { name: 'Sleight of hand', icon: '🔁', note: 'Once a round, trade one card for the next in the deck' },
  redeal: { name: 'Fresh hand', icon: '🌀', note: 'On your first turn of a round, trade your whole hand' },
  peek: { name: 'Sneak a look', icon: '👀', note: "Once a round, see the next player's hand" },
  sight: { name: 'Marked deck', icon: '🔮', note: 'You always see the top card of the deck' },
} as const;
export type Perk = keyof typeof PERKS;
/** The ones pressed during a turn. */
export type Power = 'swap' | 'redeal' | 'peek';

export const REACH_MAX = 12;
export const CUSHION = 15;
export const HEADSTART = 10;
