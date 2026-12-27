import { useState } from 'react';
import { SCORE_LIMIT } from '../game/engine';

const KEY = 'b10-limit';
const MIN = 1;
const MAX = 999;
const STEP = 10;

export const savedLimit = () => Number(localStorage.getItem(KEY)) || SCORE_LIMIT;
export const saveLimit = (limit: number) => localStorage.setItem(KEY, String(limit));

/** The score that puts a player out of a match. Type any number, or step by ten. */
export function MatchTotal({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  // What's being typed, which may be empty or half a number for a moment.
  const [draft, setDraft] = useState<string | null>(null);
  const set = (next: number) => onChange(Math.min(MAX, Math.max(MIN, next)));
  return (
    <div className="match-total panel">
      <span>Match total</span>
      <button className="round" aria-label="Lower the match total" disabled={value <= MIN} onClick={() => set(value - STEP)}>−</button>
      <input
        aria-label="Match total"
        inputMode="numeric"
        value={draft ?? String(value)}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
          setDraft(digits);
          if (Number(digits) >= MIN) set(Number(digits));
        }}
        onBlur={() => setDraft(null)}
      />
      <button className="round" aria-label="Raise the match total" disabled={value >= MAX} onClick={() => set(value + STEP)}>+</button>
    </div>
  );
}
