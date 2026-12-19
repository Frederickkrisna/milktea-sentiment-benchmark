import { SERIES } from '../charts/theme'
import type { LegendItem } from './model'

/** Legend entries coloured by series slot, in the order the chart assigns them. */
export const legend = (...labels: string[]): LegendItem[] => labels.map((label, i) => ({ label, color: SERIES[i] }))
