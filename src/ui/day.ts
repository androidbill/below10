/** Days, counted in the player's own time zone. */
const EPOCH = Date.UTC(2026, 11, 27);

/** 1 on 27 December 2026, the day the Daily Deal began. */
export const dayNumber = (date = new Date()) => Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - EPOCH) / 86400000) + 1;

/** Weeks run Monday to Sunday. */
export function weekStart(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}
