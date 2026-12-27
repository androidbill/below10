/** Line icons drawn on a 24×24 box. */
const PATHS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  play: 'M7 4.5l12 7.5-12 7.5z',
  people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-3.6 2.9-6 6.500-6s6.500 2.4 6.500 6M16 4.5a3.5 3.5 0 010 6.500M17.500 14.200c2.400.8 4 2.900 4 5.800',
  trophy: 'M8 4h8v6a4 4 0 01-8 0zM8 6H4v1a4 4 0 004 4M16 6h4v1a4 4 0 01-4 4M12 14v3M8 20h8M10 17h4v3h-4z',
  bolt: 'M13 2L4 14h6l-1 8 9-12h-6z',
  brush: 'M4 20c3 0 5-1 5-4a2.5 2.5 0 00-5 0c0 2-1 3-2 3.500zM9 14L19 4l2 2-10 10',
  chart: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  help: 'M9.500 9a2.500 2.500 0 115 0c0 2-2.500 2-2.500 4.500M12 17.500v.1M12 22a10 10 0 100-20 10 10 0 000 20z',
  sound: 'M4 9v6h4l5 4V5L8 9zM16.500 8.500a5 5 0 010 7M19 6a8.500 8.500 0 010 12',
  mute: 'M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6',
  share: 'M12 3v12M8 7l4-4 4 4M5 12v8h14v-8',
  lock: 'M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z',
  check: 'M4 12.500l5 5L20 6.500',
  star: 'M12 3l2.700 5.800 6.300.800-4.600 4.400 1.200 6.200L12 17.100l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8z',
  smile: 'M12 22a10 10 0 100-20 10 10 0 000 20zM8 14c1 2 2.400 3 4 3s3-1 4-3M9 9v.1M15 9v.1',
  refresh: 'M20 11a8 8 0 00-14-4.500L4 9M4 4v5h5M4 13a8 8 0 0014 4.500l2-2.500M20 20v-5h-5',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  info: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 11v6M12 7v.1',
  install: 'M12 4v10M8 10l4 4 4-4M5 19h14',
  exit: 'M10 4H5v16h5M14 8l4 4-4 4M9 12h9',
};
export type IconName = keyof typeof PATHS;

export function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`icon ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
