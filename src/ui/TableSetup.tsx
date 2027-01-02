import { useState } from 'react';
import { SCORE_LIMIT } from '../game/engine';
import { type Rules, STANDARD } from '../game/rules';
import type { SoloSetup } from '../net/solo';
import { HouseRules } from './HouseRules';
import { MatchTotal } from './MatchTotal';
import { Sheet } from './Sheet';
import { play } from './sounds';

/**
 * The settings for a Tour table or a Gauntlet fight, chosen before the deal.
 * Starts from the table's own, or from what was picked there last time.
 */
export function TableSetup({ title, setup, onClose, onDeal }: {
  title: string;
  /** The table's usual settings. */
  setup: SoloSetup;
  onClose: () => void;
  onDeal: (setup: SoloSetup) => void;
}) {
  const key = `b10-table:${setup.venue}`;
  const usual = { rules: { ...STANDARD, ...setup.rules }, limit: setup.limit ?? SCORE_LIMIT };
  const [picked, setPicked] = useState<{ rules: Rules; limit: number }>(() => ({ ...usual, ...JSON.parse(localStorage.getItem(key) ?? '{}') }));
  const changed = picked.limit !== usual.limit || (Object.keys(usual.rules) as (keyof Rules)[]).some((k) => picked.rules[k] !== usual.rules[k]);
  const seats = 1 + (Array.isArray(setup.bots) ? setup.bots.length : setup.bots);

  const deal = () => {
    play('tap');
    if (changed) localStorage.setItem(key, JSON.stringify(picked));
    else localStorage.removeItem(key);
    onDeal({ ...setup, ...picked });
  };

  return (
    <Sheet title={title} onClose={onClose}>
      <MatchTotal value={picked.limit} onChange={(limit) => setPicked((p) => ({ ...p, limit }))} />
      <HouseRules rules={picked.rules} players={seats} onChange={(rules) => setPicked((p) => ({ ...p, rules }))} />
      <div className="sticky">
        {changed && <button className="btn" onClick={() => { play('select'); setPicked(usual); }}>Use this table's usual settings</button>}
        <button className="btn gold big" onClick={deal}>Deal me in</button>
      </div>
    </Sheet>
  );
}
