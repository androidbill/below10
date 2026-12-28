/** What the computer players have to say for themselves. */
import { useEffect, useRef, useState } from 'react';
import type { PublicState } from '../net/room';
import { type AvatarId, parseName } from './players';

type Moment = 'hello' | 'big' | 'took' | 'close';

const LINES: Partial<Record<AvatarId, Record<Moment, string[]>>> = {
  fox: { hello: ['Keep your eyes on me.', 'Shall we?'], big: ['Lighter already.', 'Did you see that?'], took: ['I was hoping you’d leave that.'], close: ['I’m feeling lucky.'] },
  panda: { hello: ['Hi! Good luck!', 'Snacks are on me.'], big: ['Ooh, look at that!', 'Bye-bye, cards.'], took: ['Mine now, thank you.'], close: ['Uh oh. For you.'] },
  frog: { hello: ['Ribbit. Ready!', 'Be gentle, okay?'], big: ['Big hop!', 'Wheee!'], took: ['Yoink.'], close: ['Is this low? I think it’s low.'] },
  owl: { hello: ['I count every card.', 'Good evening.'], big: ['Precisely as planned.'], took: ['Noted, and taken.'], close: ['The odds favour me.'] },
  tiger: { hello: ['Let’s hunt.', 'No mercy today.'], big: ['Roar!', 'Gone in one bite.'], took: ['I’ll take that.'], close: ['Careful now.'] },
  octopus: { hello: ['Eight arms, seven cards.'], big: ['Many hands, light work.'], took: ['Just borrowing.'], close: ['I can taste it.'] },
  lion: { hello: ['Bow to the table.', 'A royal game.'], big: ['Magnificent.'], took: ['By royal decree, mine.'], close: ['Kneel soon.'] },
  monkey: { hello: ['Hehe, hi!'], big: ['Ha ha! Gone!', 'Watch this!'], took: ['Swiped it!'], close: ['Almost, almost!'] },
  wolf: { hello: ['Let’s begin.'], big: ['Lean and quick.'], took: ['Mine.'], close: ['I smell a declare.'] },
  unicorn: { hello: ['Make a wish.'], big: ['Sparkly clean.'], took: ['How kind of you.'], close: ['Feeling magical.'] },
  dragon: { hello: ['You dare sit here?'], big: ['Burned.'], took: ['My hoard grows.'], close: ['Tremble.'] },
  cat: { hello: ['Purr-fect.', 'Try to keep up.'], big: ['Too easy.'], took: ['Finders, keepers.'], close: ['Nine lives, few points.'] },
};

const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

export function useBanter(game: PublicState, bots: { id: string; name: string }[]) {
  const [said, setSaid] = useState<{ id: string; text: string; key: number } | null>(null);
  const last = useRef(game.version);

  const say = (id: string, moment: Moment) => {
    const bot = bots.find((b) => b.id === id);
    const lines = bot && LINES[parseName(bot.name).avatar]?.[moment];
    if (lines) setSaid({ id, text: pick(lines), key: Date.now() });
  };

  // A greeting as the cards go out.
  useEffect(() => {
    if (!bots.length || game.lastMover || game.roundNo !== 1) return;
    const id = setTimeout(() => say(bots[Math.floor(Math.random() * bots.length)].id, 'hello'), 1500);
    return () => clearTimeout(id);
  }, [bots.length > 0]);

  useEffect(() => {
    if (last.current === game.version) return;
    last.current = game.version;
    const mover = game.lastMover;
    // Speak only when a throw has just landed, and not on every one.
    if (!mover || game.phase !== 'draw') return;
    const move = game.moves[mover];
    const player = game.players.find((p) => p.id === mover);
    if (move.threw.length > 2 || (move.threw.length === 2 && Math.random() < 0.4)) say(mover, 'big');
    else if (move.took !== null && Math.random() < 0.25) say(mover, 'took');
    else if (player && player.cards >= 0 && player.cards <= 3 && Math.random() < 0.35) say(mover, 'close');
  }, [game.version]);

  useEffect(() => {
    if (!said) return;
    const id = setTimeout(() => setSaid(null), 2600);
    return () => clearTimeout(id);
  }, [said]);

  return said;
}
