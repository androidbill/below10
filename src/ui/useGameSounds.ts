import { useEffect, useRef } from 'react';
import type { PublicState } from '../net/room';
import { buzz, play } from './sounds';

/** Deals and throws, heard by everyone at the table. The results screen makes its own sounds. */
export function useGameSounds(game: PublicState | null, me: string) {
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
    // A nudge when play reaches you, unless the deal is still being heard.
    if (before && !dealt && game.status === 'playing' && game.turnId === me && before.turnId !== me) {
      play('yourTurn', 0.35);
      buzz([120, 70, 120]);
    }
  }, [game, me]);
}
