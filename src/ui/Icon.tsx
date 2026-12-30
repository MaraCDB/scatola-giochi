const PATHS = {
  plus: 'M12 5v14M5 12h14',
  back: 'M19 12H5M11 6l-6 6 6 6',
  forward: 'M5 12h14M13 6l6 6-6 6',
  door: 'M3 21h3M13 5h5v16h3M13 3.5 6 5v14.5l7 1.5ZM10 12.5v.5',
  check: 'M5 13l5 5 9-11',
  soundOn: 'M3 9.5v5h4l5 4.5V5L7 9.5ZM16 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
  soundOff: 'M3 9.5v5h4l5 4.5V5L7 9.5ZM16 9.5l5 5M21 9.5l-5 5',
  play: 'M8 5l11 7-11 7Z',
  close: 'M6 6l12 12M18 6L6 18',
  home: 'M3 11.5L12 4l9 7.5M6 10v10h12V10',
  replay: 'M5 12a7 7 0 1 0 2.5-5.4M7.5 2.5v4.1h4.1',
  guest: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20c0-4 2.5-6 6-6s6 2 6 6M18 7v6M15 10h6',
  robot: 'M6 9h12v10H6ZM12 9V5M9.5 13v.5M14.5 13v.5M10 16h4M3 12v4M21 12v4',
  lock: 'M8 11V8a4 4 0 0 1 8 0v3M5 11h14v10H5Z',
  print: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7Z',
  scissors: 'M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8.5 7.8 20 17M8.5 16.2 20 7',
  star: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7Z',
} as const;

export type IconName = keyof typeof PATHS;

/**
 * Decorative line icon in the current text colour.
 */
export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      class="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="3"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
