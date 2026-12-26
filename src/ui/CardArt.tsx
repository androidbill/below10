/** Our own picture-card art: simple gold emblems, outlined in the suit's colour. */
const GOLD = '#f2b51d';

const ART: Record<number, { view: string; body: React.ReactNode }> = {
  // Jack: a plumed helmet.
  10: {
    view: '0 0 40 44',
    body: (
      <>
        <path d="M21 12C24 2 34 1 39 6c-6 0-9 3-10 9z" fill="currentColor" />
        <path d="M7 40V24C7 15 13 10 21 10s13 5 13 14v16l-7-5-6 6-6-6z" fill={GOLD} />
        <path d="M11 23h20v5H23v9h-4v-9h-8z" fill="currentColor" />
      </>
    ),
  },
  // Queen: a tiara with pearls.
  11: {
    view: '0 0 40 40',
    body: (
      <>
        <path d="M5 32 3 14l9 8 8-15 8 15 9-8-2 18z" fill={GOLD} />
        <rect x="5" y="32" width="30" height="5" rx="2" fill={GOLD} />
        <circle cx="3" cy="11" r="3" fill="currentColor" /><circle cx="20" cy="5" r="3.5" fill="currentColor" /><circle cx="37" cy="11" r="3" fill="currentColor" />
        <circle cx="20" cy="27" r="3" fill="currentColor" />
      </>
    ),
  },
  // King: a tall crown topped with a cross.
  12: {
    view: '0 0 40 44',
    body: (
      <>
        <path d="M18 2h4v4h4v4h-4v6h-4v-6h-4V6h4z" fill="currentColor" />
        <path d="M6 36 3 16c6-2 10 2 11 6 1-6 3-9 6-9s5 3 6 9c1-4 5-8 11-6l-3 20z" fill={GOLD} />
        <rect x="6" y="36" width="28" height="6" rx="2" fill={GOLD} />
        <circle cx="13" cy="30" r="2.5" fill="currentColor" /><circle cx="20" cy="29" r="3" fill="currentColor" /><circle cx="27" cy="30" r="2.5" fill="currentColor" />
      </>
    ),
  },
  // Joker: a three-pointed cap with bells.
  13: {
    view: '0 0 44 40',
    body: (
      <>
        <path d="M10 30C3 24 3 16 5 13c6 1 11 5 13 10z" fill="currentColor" />
        <path d="M34 30c7-6 7-14 5-17-6 1-11 5-13 10z" fill="currentColor" />
        <path d="M11 31C13 18 17 9 22 5c5 4 9 13 11 26z" fill={GOLD} />
        <rect x="10" y="30" width="24" height="7" rx="3" fill="currentColor" />
        <circle cx="5" cy="12" r="3.5" fill={GOLD} /><circle cx="22" cy="5" r="3.5" fill="currentColor" /><circle cx="39" cy="12" r="3.5" fill={GOLD} />
      </>
    ),
  },
};

export const hasArt = (rank: number) => rank in ART;

export function CardArt({ rank }: { rank: number }) {
  const { view, body } = ART[rank];
  return <svg className="art" viewBox={view} aria-hidden="true">{body}</svg>;
}
