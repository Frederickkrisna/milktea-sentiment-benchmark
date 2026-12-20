/**
 * Chart colours mirror tokens.css. ECharts draws on canvas, so it needs raw
 * values rather than CSS variables. Keep both files in step.
 */
export const ink = '#2b1a12'
export const ink2 = '#5e4a3d'
export const ink3 = '#6f5b4c'
export const surface = '#ffffff'
export const grid = '#f0e8dd'
export const accent = '#b5541f'
export const muted = '#d4b896'

/** Categorical series in fixed order: blue, orange, green. Never cycled. */
export const SERIES = ['#2f6db5', '#d97a2b', '#2e9a78'] as const

/** Sequential ramp end points for the sentiment matrix. */
export const SEQ_LOW = [247, 236, 224] as const
export const SEQ_HIGH = [90, 42, 18] as const

export const FONT = "'Onest Variable', ui-sans-serif, system-ui, sans-serif"

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
