import { TURN_CHOICES, TURN_SECONDS } from '../net/room';

const KEY = 'b10-turn';
export const savedTurn = () => {
  const saved = Number(localStorage.getItem(KEY));
  return TURN_CHOICES.includes(saved) ? saved : TURN_SECONDS;
};
export const saveTurn = (seconds: number) => localStorage.setItem(KEY, String(seconds));

/** How long each player has for a turn in an online room. */
export function TurnTimer({ value, onChange }: { value: number; onChange: (seconds: number) => void }) {
  return (
    <div className="turn-timer panel" role="group" aria-label="Turn timer">
      <span>Turn timer</span>
      {TURN_CHOICES.map((s) => (
        <button key={s} className={s === value ? 'chip on' : 'chip'} aria-pressed={s === value} onClick={() => onChange(s)}>{s}s</button>
      ))}
    </div>
  );
}
