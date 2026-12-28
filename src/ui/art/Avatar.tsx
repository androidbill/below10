/** The characters, drawn as medallion portraits. */
import type { ReactNode } from 'react';
import { type AvatarId, parseName } from '../players';

const INK = '#1c1a24';

const eyes = (y = 50, dx = 13, r = 4.2) => (
  <g className="blink" style={{ transformOrigin: `50px ${y}px` }}>
    {[-dx, dx].map((d) => (
      <g key={d}>
        <circle cx={50 + d} cy={y} r={r} fill={INK} />
        <circle cx={50 + d + 1.4} cy={y - 1.5} r={r * 0.33} fill="#fff" />
      </g>
    ))}
  </g>
);
const smile = (y = 68, w = 8) => <path d={`M${50 - w} ${y}q${w} ${w * 0.8} ${w * 2} 0`} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />;
const nose = (y = 61, w = 6) => <path d={`M${50 - w} ${y}q${w} -3 ${w * 2} 0q-${w * 0.5} ${w * 0.9} -${w} ${w * 0.9}t-${w} -${w * 0.9}Z`} fill={INK} />;

const ART: Record<AvatarId, { bg: [string, string]; body: ReactNode }> = {
  fox: {
    bg: ['#2f8f9d', '#14414f'],
    body: (
      <>
        <path d="M18 12l24 20-24 16ZM82 12L58 32l24 16Z" fill="#e8702a" />
        <path d="M23 21l13 11-13 9ZM77 21L64 32l13 9Z" fill="#5b2a14" />
        <path d="M50 24c22 0 34 17 36 33L50 90 14 57c2-16 14-33 36-33Z" fill="#f4822f" />
        <path d="M14 57c14-2 26 4 36 14 10-10 22-16 36-14L50 90Z" fill="#fff3e4" />
        {eyes(52)}{nose(74, 6)}
      </>
    ),
  },
  panda: {
    bg: ['#c8566b', '#5d1f33'],
    body: (
      <>
        <circle cx="24" cy="26" r="13" fill={INK} /><circle cx="76" cy="26" r="13" fill={INK} />
        <ellipse cx="50" cy="56" rx="36" ry="33" fill="#f7f4ee" />
        <ellipse cx="35" cy="52" rx="10" ry="12" fill={INK} transform="rotate(28 35 52)" />
        <ellipse cx="65" cy="52" rx="10" ry="12" fill={INK} transform="rotate(-28 65 52)" />
        <circle cx="37" cy="51" r="4" fill="#fff" /><circle cx="63" cy="51" r="4" fill="#fff" />
        {eyes(51, 13, 2.6)}{nose(65)}{smile(74, 6)}
      </>
    ),
  },
  frog: {
    bg: ['#4d6fc4', '#1c2b62'],
    body: (
      <>
        <circle cx="31" cy="34" r="15" fill="#4fae52" /><circle cx="69" cy="34" r="15" fill="#4fae52" />
        <ellipse cx="50" cy="62" rx="38" ry="28" fill="#5cbf5a" />
        <circle cx="31" cy="34" r="9.5" fill="#fff" /><circle cx="69" cy="34" r="9.5" fill="#fff" />
        {eyes(35, 19, 5)}
        <path d="M24 63q26 22 52 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <circle cx="23" cy="60" r="4.5" fill="#f08a8a" opacity=".7" /><circle cx="77" cy="60" r="4.5" fill="#f08a8a" opacity=".7" />
      </>
    ),
  },
  owl: {
    bg: ['#7a55b8', '#2d1c52'],
    body: (
      <>
        <path d="M17 16l22 12H61l22-12-4 30c6 30-10 46-29 46S15 76 21 46Z" fill="#9b6a43" />
        <circle cx="36" cy="48" r="17" fill="#f3e2c3" /><circle cx="64" cy="48" r="17" fill="#f3e2c3" />
        <circle cx="36" cy="48" r="9" fill="#f7b731" /><circle cx="64" cy="48" r="9" fill="#f7b731" />
        {eyes(48, 14, 4.8)}
        <path d="M43 60h14L50 73Z" fill="#f08a24" />
        <path d="M38 80l6 5 6-5 6 5 6-5" fill="none" stroke="#f3e2c3" strokeWidth="2.5" />
      </>
    ),
  },
  tiger: {
    bg: ['#2e7d5b', '#0f3527'],
    body: (
      <>
        <circle cx="23" cy="29" r="12" fill="#f19a2c" /><circle cx="77" cy="29" r="12" fill="#f19a2c" />
        <circle cx="23" cy="29" r="6" fill="#5a2d10" /><circle cx="77" cy="29" r="6" fill="#5a2d10" />
        <ellipse cx="50" cy="56" rx="36" ry="34" fill="#f7a531" />
        <path d="M50 22l-5 16h10ZM34 25l3 13 7-3ZM66 25l-3 13-7-3ZM14 52l15 3-14 6ZM86 52l-15 3 14 6Z" fill={INK} />
        <ellipse cx="50" cy="71" rx="20" ry="15" fill="#fff3e0" />
        {eyes(52)}{nose(63)}{smile(74, 7)}
      </>
    ),
  },
  octopus: {
    bg: ['#e0a33d', '#7a4a10'],
    body: (
      <>
        <path d="M16 82c10 4 12-10 14-18M84 82c-10 4-12-10-14-18M28 90c12 0 8-18 14-24M72 90c-12 0-8-18-14-24M50 92V68" fill="none" stroke="#b04a9c" strokeWidth="10" strokeLinecap="round" />
        <path d="M20 52c0-22 13-36 30-36s30 14 30 36c0 16-13 22-30 22S20 68 20 52Z" fill="#c95bb3" />
        <ellipse cx="38" cy="28" rx="9" ry="5" fill="#fff" opacity=".3" transform="rotate(-28 38 28)" />
        <circle cx="37" cy="49" r="9" fill="#fff" /><circle cx="63" cy="49" r="9" fill="#fff" />
        {eyes(50, 13, 5)}{smile(63, 7)}
      </>
    ),
  },
  lion: {
    bg: ['#3d6e9e', '#152c46'],
    body: (
      <>
        {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={50 + 30 * Math.cos((i / 14) * 6.283)} cy={54 + 30 * Math.sin((i / 14) * 6.283)} r="12" fill={i % 2 ? '#a4561f' : '#bd6a26'} />)}
        <circle cx="50" cy="55" r="29" fill="#f5b94a" />
        <circle cx="28" cy="33" r="8" fill="#f5b94a" /><circle cx="72" cy="33" r="8" fill="#f5b94a" />
        <ellipse cx="50" cy="69" rx="17" ry="12" fill="#ffedc9" />
        {eyes(50, 12)}{nose(61)}{smile(73, 6)}
      </>
    ),
  },
  monkey: {
    bg: ['#4f9c8a', '#173f37'],
    body: (
      <>
        <circle cx="17" cy="52" r="14" fill="#8a5530" /><circle cx="83" cy="52" r="14" fill="#8a5530" />
        <circle cx="17" cy="52" r="7" fill="#f2c9a2" /><circle cx="83" cy="52" r="7" fill="#f2c9a2" />
        <circle cx="50" cy="52" r="33" fill="#8a5530" />
        <path d="M50 40c-6-12-28-8-24 9 2 10-4 18 5 27s33 9 38 0 3-17 5-27c4-17-18-21-24-9Z" fill="#f2c9a2" />
        {eyes(52, 11)}
        <circle cx="46" cy="64" r="1.8" fill={INK} /><circle cx="54" cy="64" r="1.8" fill={INK} />{smile(72, 10)}
      </>
    ),
  },
  wolf: {
    bg: ['#b0563a', '#4b1d12'],
    body: (
      <>
        <path d="M17 10l27 22-24 16ZM83 10L56 32l24 16Z" fill="#7d8798" />
        <path d="M23 21l13 12-11 9ZM77 21L64 33l11 9Z" fill="#c9cfda" />
        <path d="M50 24c21 0 33 16 34 32l6 8-16 6-24 22-24-22-16-6 6-8c1-16 13-32 34-32Z" fill="#8d97a8" />
        <path d="M50 44l10 22 22 2-32 24-32-24 22-2Z" fill="#eef0f4" />
        {eyes(52, 15)}{nose(72, 7)}
      </>
    ),
  },
  unicorn: {
    bg: ['#5960b8', '#1f2058'],
    body: (
      <>
        <path d="M50 2l8 30H42Z" fill="#f6c945" /><path d="M46 17l9-3M44 25l12-4" stroke="#b8871a" strokeWidth="2" />
        <path d="M28 20l15 14-17 8ZM72 20L57 34l17 8Z" fill="#f4eefb" />
        <path d="M22 46c0-18 62-18 56 6l-6 26c-4 16-40 16-44 0Z" fill="#fbf7ff" />
        <path d="M26 32c14-10 30-6 36 6-12-4-18 2-22 12-2-8-8-8-14-4-4 12-2 26-8 34-8-14-6-36 8-48Z" fill="#e879c6" />
        <path d="M74 34c10 12 12 34 4 46-4-10-2-24-8-34Z" fill="#6fd3e0" />
        {eyes(55, 12)}
        <ellipse cx="50" cy="77" rx="15" ry="9" fill="#f3cfe4" />
        <circle cx="45" cy="76" r="1.8" fill={INK} /><circle cx="55" cy="76" r="1.8" fill={INK} />
      </>
    ),
  },
  dragon: {
    bg: ['#9c3550', '#3d0d1e'],
    body: (
      <>
        <path d="M24 34L10 8l26 16ZM76 34L90 8 64 24Z" fill="#f2d27a" />
        <path d="M50 20c24 0 36 18 34 36-1 8-8 8-8 14 0 14-12 22-26 22S24 84 24 70c0-6-7-6-8-14-2-18 10-36 34-36Z" fill="#2fa57d" />
        <path d="M50 20l-6 12 6-4 6 4Z" fill="#f2d27a" />
        <path d="M28 44l18 6M72 44l-18 6" stroke="#146049" strokeWidth="4" strokeLinecap="round" />
        {eyes(54, 14)}
        <ellipse cx="50" cy="74" rx="18" ry="11" fill="#7fd1ac" />
        <circle cx="43" cy="72" r="2.4" fill={INK} /><circle cx="57" cy="72" r="2.4" fill={INK} />
        <path d="M38 82l5 6 3-6M62 82l-5 6-3-6" fill="#fff" />
      </>
    ),
  },
  cat: {
    bg: ['#d17b2f', '#6a3309'],
    body: (
      <>
        <path d="M18 16l26 18-24 14ZM82 16L56 34l24 14Z" fill="#3b3a4a" />
        <path d="M23 24l12 9-11 7ZM77 24L65 33l11 7Z" fill="#f0a0ae" />
        <ellipse cx="50" cy="57" rx="35" ry="31" fill="#45445a" />
        <path d="M19 47h27l-3 14q-10 5-19 0ZM54 47h27l-5 14q-9 5-19 0Z" fill={INK} />
        <path d="M45 48q5-4 10 0" fill="none" stroke={INK} strokeWidth="3" />
        <path d="M25 50l8 0M60 50l8 0" stroke="#8fe8ff" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M46 66h8l-4 4Z" fill="#f0a0ae" />
        <path d="M41 75q9 7 20-2" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M30 68l-18-3M30 73l-17 4M70 68l18-3M70 73l17 4" stroke="#cfd0e0" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },
  penguin: {
    bg: ['#4fb3d9', '#12506b'],
    body: (
      <>
        <ellipse cx="50" cy="60" rx="34" ry="40" fill="#242a3d" />
        <path d="M50 40c-8-12-27-6-24 10 2 12-2 40 24 46 26-6 22-34 24-46 3-16-16-22-24-10Z" fill="#f7f6f0" />
        {eyes(50, 11)}
        <path d="M39 61q11-7 22 0l-11 11Z" fill="#f5a623" />
        <path d="M30 84q20 10 40 0v10H30Z" fill="#d93a4e" />
      </>
    ),
  },
  robot: {
    bg: ['#8a93a8', '#2a3040'],
    body: (
      <>
        <path d="M50 24V10" stroke="#cfd6e4" strokeWidth="3" /><circle cx="50" cy="10" r="5" fill="#ff5d6c" />
        <rect x="9" y="46" width="9" height="20" rx="3" fill="#c79a2e" /><rect x="82" y="46" width="9" height="20" rx="3" fill="#c79a2e" />
        <rect x="17" y="24" width="66" height="64" rx="18" fill="#d7dde9" />
        <rect x="24" y="36" width="52" height="28" rx="12" fill="#1c2233" />
        <g className="blink" style={{ transformOrigin: '50px 50px' }}>
          <circle cx="38" cy="50" r="6" fill="#6ff0e0" /><circle cx="62" cy="50" r="6" fill="#6ff0e0" />
        </g>
        <path d="M34 74h32M40 70v8M50 70v8M60 70v8" stroke="#3a4157" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  ghost: {
    bg: ['#4a3b8f', '#140c33'],
    body: (
      <>
        <path d="M20 54c0-24 13-38 30-38s30 14 30 38v34l-10-8-10 10-10-10-10 10-10-10-10 8Z" fill="#f2efff" />
        <ellipse cx="34" cy="62" rx="5" ry="3" fill="#f3a6c4" /><ellipse cx="66" cy="62" rx="5" ry="3" fill="#f3a6c4" />
        {eyes(50, 11, 5.4)}
        <ellipse cx="50" cy="67" rx="5.5" ry="7" fill={INK} />
      </>
    ),
  },
};

export function Avatar({ id, className = '' }: { id: AvatarId; className?: string }) {
  const { bg, body } = ART[id];
  return (
    <svg viewBox="0 0 100 100" className={`avatar ${className}`} aria-hidden="true">
      <defs>
        <radialGradient id={`av-${id}`} cx="50%" cy="28%" r="80%">
          <stop offset="0" stopColor={bg[0]} />
          <stop offset="1" stopColor={bg[1]} />
        </radialGradient>
        <clipPath id="av-clip"><circle cx="50" cy="50" r="49" /></clipPath>
      </defs>
      <circle cx="50" cy="50" r="49" fill={`url(#av-${id})`} />
      <g clipPath="url(#av-clip)">{body}</g>
    </svg>
  );
}

/** The portrait that goes with a name as stored at the table. */
export const Face = ({ name, className }: { name: string; className?: string }) => <Avatar id={parseName(name).avatar} className={className} />;
