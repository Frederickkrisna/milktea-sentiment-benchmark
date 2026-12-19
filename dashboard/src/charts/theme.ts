/**
 * Chart colours mirror tokens.css. ECharts draws on canvas, so it needs raw
 * values rather than CSS variables. Keep both files in step.
 */
export const ink = '#18181b'
export const ink2 = '#52525b'
export const ink3 = '#6b6b74'
export const surface = '#ffffff'
export const grid = '#ecece8'
export const accent = '#5038d1'
export const muted = '#c9c9d3'

/** Categorical series in fixed order: blue, orange, aqua. Never cycled. */
export const SERIES = ['#257de0', '#f47230', '#00b894'] as const

/** Sequential ramp end points for the sentiment matrix. */
export const SEQ_LOW = [239, 236, 252] as const
export const SEQ_HIGH = [44, 29, 140] as const

export const FONT = "'Geist Variable', ui-sans-serif, system-ui, sans-serif"

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
