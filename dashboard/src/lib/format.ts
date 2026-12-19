/** Indonesian number formatting, identical to the original dashboard. */

/** Fixed decimals with id-ID separators. Non-numbers pass through unchanged. */
export function fmt(value: unknown, decimals = 4): string {
  if (typeof value !== 'number') return String(value)
  return value.toLocaleString('id-ID', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

export const ints = (value: number) => fmt(value, 0)

export const pct = (value: number) => fmt(100 * value, 1) + '%'
