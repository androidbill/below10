import { useEffect, useRef } from 'react';
import type { PublicState } from '../net/room';
import { play } from './sounds';

/** Deals and throws, heard by everyone at the table. The results screen makes its own sounds. */
export function useGameSounds(game: PublicState | null) {
  const last = useRef<PublicState | null>(null);
  useEffect(() => {
    const before = last.current;
    last.current = game;
    if (!game) return;
    const thrown = game.lastThrow;
    // A fresh deal has no throws yet. Reopening a game part way through stays quiet.
    const dealt = game.status === 'playing' && !game.lastMover && (!before || before.roundNo !== game.roundNo || before.status !== 'playing');
    if (dealt) play('deal');
    else if (before && thrown.length && thrown.join() !== before.lastThrow.join()) {
      play(thrown.length > 2 ? 'triple' : thrown.length === 2 ? 'pair' : 'play');
    }
  }, [game]);
}
