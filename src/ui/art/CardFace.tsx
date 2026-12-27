/**
 * Every card face, drawn as vectors on a 100×140 card. The corner index is large and
 * sits in the left third, so a card can still be read when it is tucked under its neighbour.
 */
import { type Card, RANKS, isJoker, rankOf, suitOf } from '../../game/cards';
import { Suit } from './suits';

/** Pip centres for 2 to 10, within the middle of the card. */
const L = 36, C = 54, R = 72;
const PIPS: Record<number, [number, number][]> = {
  2: [[C, 36], [C, 104]],
  3: [[C, 36], [C, 70], [C, 104]],
  4: [[L, 36], [R, 36], [L, 104], [R, 104]],
  5: [[L, 36], [R, 36], [C, 70], [L, 104], [R, 104]],
  6: [[L, 36], [R, 36], [L, 70], [R, 70], [L, 104], [R, 104]],
  7: [[L, 36], [R, 36], [C, 53], [L, 70], [R, 70], [L, 104], [R, 104]],
  8: [[L, 36], [R, 36], [C, 53], [L, 70], [R, 70], [C, 87], [L, 104], [R, 104]],
  9: [[L, 32], [R, 32], [L, 57], [R, 57], [C, 70], [L, 83], [R, 83], [L, 108], [R, 108]],
  10: [[L, 32], [R, 32], [C, 44], [L, 57], [R, 57], [L, 83], [R, 83], [C, 96], [L, 108], [R, 108]],
};

const GOLD = '#d9a93f';
const GOLD_LIGHT = '#f6d98a';
const INK = '#20202c';
const SKIN = '#f0c9a0';

/** One half of a court figure, from the head to the waist. The other half is this turned round. */
function Half({ rank, suit, tint }: { rank: number; suit: number; tint: string }) {
  const hair = rank === 11 ? '#7b3f1d' : rank === 12 ? '#cfd3da' : '#b9822f';
  return (
    <g stroke={INK} strokeWidth=".8" strokeLinejoin="round">
      {/* Robe */}
      <path d="M28 70V62c2-9 10-12 17-13l9 6 9-6c7 1 15 4 17 13v8Z" fill={tint} />
      <path d="M45 49l9 21 9-21-9 6Z" fill={GOLD_LIGHT} />
      <path d="M31 70c1-8 3-13 7-17l6 17ZM77 70c-1-8-3-13-7-17l-6 17Z" fill={GOLD} />
      <circle cx="54" cy="64" r="2.6" fill={tint} />
      {/* Hair behind the face */}
      {rank === 11 && <path d="M41 32c-6 9-4 18 1 21l6-6h12l6 6c5-3 7-12 1-21Z" fill={hair} />}
      {rank !== 11 && <path d="M42 33c-3 7-2 13 3 15h18c5-2 6-8 3-15Z" fill={hair} />}
      {/* Face */}
      <path d="M45 31h18v9c0 6-4 11-9 11s-9-5-9-11Z" fill={SKIN} />
      <path d="M49 37h3M56 37h3" fill="none" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M54 38v4h-2" fill="none" strokeWidth=".6" />
      {rank === 12
        ? <path d="M45 41c1 9 5 14 9 15 4-1 8-6 9-15-3 3-6 2-9 1-3 1-6 2-9-1Z" fill={hair} />
        : <path d="M51 45.5c2 1.2 4 1.2 6 0" fill="none" stroke="#a53a3a" strokeWidth="1.3" strokeLinecap="round" />}
      {/* Headwear */}
      {rank === 10 && (
        <>
          <path d="M42 32c0-10 6-14 13-14s11 5 11 14Z" fill={tint} />
          <path d="M42 29h24v4H42Z" fill={GOLD} />
          <path d="M60 20c2-9 10-10 17-7-7 1-9 4-11 11Z" fill={GOLD_LIGHT} />
        </>
      )}
      {rank === 11 && (
        <>
          <path d="M43 31l-2-12 8 6 5-11 5 11 8-6-2 12Z" fill={GOLD} />
          <circle cx="54" cy="14" r="2.6" fill={tint} />
          <circle cx="41" cy="19" r="1.8" fill={tint} /><circle cx="67" cy="19" r="1.8" fill={tint} />
        </>
      )}
      {rank === 12 && (
        <>
          <path d="M42 31l-3-15c5-1 8 2 9 6 0-5 3-8 6-8s6 3 6 8c1-4 4-7 9-6l-3 15Z" fill={GOLD} />
          <path d="M52 8h4v3h3v3h-3v4h-4v-4h-3v-3h3Z" fill={GOLD_LIGHT} />
          <circle cx="54" cy="25" r="2.4" fill={tint} />
        </>
      )}
      {/* What they hold: a spear, a flower or a sword */}
      {rank === 10 && <path d="M32 68V26l3-9 3 9-2 1v41Z" fill={GOLD_LIGHT} />}
      {rank === 11 && (
        <>
          <path d="M35 68V38" fill="none" stroke="#3d7a4a" strokeWidth="2" />
          <circle cx="35" cy="34" r="6" fill={tint} /><circle cx="35" cy="34" r="2.4" fill={GOLD_LIGHT} />
        </>
      )}
      {rank === 12 && <path d="M73 68V18l3-7 3 7v50ZM69 52h14v4H69Z" fill="#dfe4ea" />}
      <Suit suit={suit} x={rank === 12 ? 35 : 74} y={25} size={13} />
    </g>
  );
}

function Court({ rank, suit }: { rank: number; suit: number }) {
  const tint = suit === 1 || suit === 2 ? '#b3263f' : '#2b3a6b';
  return (
    <g>
      <rect x="27" y="7" width="54" height="126" rx="4" fill="#f4e7c4" stroke={GOLD} strokeWidth="1.6" />
      <Half rank={rank} suit={suit} tint={tint} />
      <g transform="rotate(180 54 70)"><Half rank={rank} suit={suit} tint={tint} /></g>
      <path d="M28 70h52" stroke={GOLD} strokeWidth="1.4" />
      <rect x="29.5" y="9.5" width="49" height="121" rx="3" fill="none" stroke={GOLD} strokeWidth=".6" />
    </g>
  );
}

function Ace({ suit }: { suit: number }) {
  return (
    <g>
      <circle cx="56" cy="72" r="31" fill="none" stroke={GOLD} strokeWidth=".9" />
      <circle cx="56" cy="72" r="27" fill="none" stroke={GOLD} strokeWidth=".5" strokeDasharray="1.2 2.4" />
      {Array.from({ length: 24 }, (_, i) => (
        <path key={i} d={i % 2 ? 'M56 37v-4' : 'M56 37v-7'} stroke={GOLD} strokeWidth=".9" transform={`rotate(${i * 15} 56 72)`} />
      ))}
      <Suit suit={suit} x={56} y={72} size={40} />
    </g>
  );
}

function Jester() {
  return (
    <g stroke={INK} strokeWidth=".9" strokeLinejoin="round">
      <rect x="27" y="7" width="66" height="126" rx="4" fill="#2a1d4d" stroke={GOLD} strokeWidth="1.6" />
      <path d="M42 66C28 60 26 42 33 30c3 14 14 18 22 25Z" fill="#c2334f" />
      <path d="M78 66c14-6 16-24 9-36-3 14-14 18-22 25Z" fill="#2f8f7a" />
      <path d="M44 66c2-22 6-36 16-46 10 10 14 24 16 46Z" fill={GOLD} />
      <circle cx="33" cy="28" r="4" fill={GOLD_LIGHT} /><circle cx="60" cy="18" r="4" fill={GOLD_LIGHT} /><circle cx="87" cy="28" r="4" fill={GOLD_LIGHT} />
      <rect x="42" y="64" width="36" height="7" rx="3" fill="#c2334f" />
      <path d="M46 71h28v8c0 9-6 17-14 17s-14-8-14-17Z" fill={SKIN} />
      <path d="M50 79l5-2 1 4ZM70 79l-5-2-1 4Z" fill={INK} stroke="none" />
      <path d="M51 86c5 6 13 6 18 0-4 2-14 2-18 0Z" fill="#fff" />
      <path d="M36 122l6-24 9 8 9-11 9 11 9-8 6 24Z" fill="#c2334f" />
      <circle cx="42" cy="98" r="3" fill={GOLD_LIGHT} /><circle cx="60" cy="95" r="3" fill={GOLD_LIGHT} /><circle cx="78" cy="98" r="3" fill={GOLD_LIGHT} />
    </g>
  );
}

export function CardFace({ card }: { card: Card }) {
  const joker = isJoker(card);
  const rank = rankOf(card);
  const suit = suitOf(card);
  const red = suit === 1 || suit === 2;
  return (
    <svg viewBox="0 0 100 140" className={`face-art ${joker ? 'joker' : red ? 'red' : 'black'}`} aria-hidden="true">
      {joker ? (
        <>
          <Jester />
          {'JOKER'.split('').map((c, i) => <text key={i} x="14" y={22 + i * 17} className="joker-letter">{c}</text>)}
          <g className="corner mini-only"><text x="15" y="42" className="rank">★</text></g>
        </>
      ) : (
        <>
          <g className="corner">
            <text x="15" y="29" className="rank" textLength={rank === 9 ? 23 : undefined} lengthAdjust="spacingAndGlyphs">{RANKS[rank]}</text>
            <Suit suit={suit} x={15} y={45} size={19} />
          </g>
          {rank >= 10 ? <Court rank={rank} suit={suit} /> : rank === 0 ? <Ace suit={suit} /> : (
            PIPS[rank + 1].map(([x, y], i) => <Suit key={i} suit={suit} x={x + 6} y={y} size={rank >= 7 ? 17 : 20} flip={y > 75} />)
          )}
          {rank < 10 && <Suit suit={suit} x={86} y={127} size={12} flip />}
        </>
      )}
    </svg>
  );
}
