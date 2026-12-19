/** Small stroke icon set on a 24px grid. Decorative by default. */
const PATHS = {
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  download: 'M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19h14',
  refresh: 'M20 11a8 8 0 0 0-14.3-4.9L4 8m0-4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16m0 4v-4h-4',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z',
  send: 'M4 12 20 4l-4 16-4-7-8-1Z',
  rotate: 'M3 12a9 9 0 1 0 3-6.7M3 4v4h4',
  stir: 'M12 12c2-1 2 3-1 3-5 0-5-8 1-8 8 0 9 13-1 13A9 9 0 0 1 5 4',
  info: 'M12 16v-5m0-3h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  close: 'm6 6 12 12M18 6 6 18',
  up: 'M12 19V5m-6 6 6-6 6 6',
  check: 'm5 12 5 5 9-10',
  alert: 'M12 8v5m0 3h.01M10.3 4.3 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, label }: { name: IconName; label?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
