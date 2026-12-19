import { COSTS } from './config'
import type { Row, TableSpec } from './model'

export interface Sort {
  key: string
  direction: 1 | -1
}

export const UNSORTED: Sort = { key: '', direction: -1 }

/** The table's own default applies whenever the current sort column is not in it. */
export function effectiveSort(sort: Sort, table: TableSpec): Sort {
  return table.columns.some(c => c.key === sort.key) ? sort : { key: table.order, direction: table.direction ?? -1 }
}

export function sortRows(rows: Row[], { key, direction }: Sort): Row[] {
  return rows.slice().sort((a, b) => {
    const x = a[key]
    const y = b[key]
    return direction * (typeof x === 'number' ? x - (y as number) : String(x).localeCompare(String(y), 'id'))
  })
}

/** Clicking a header flips the current column; a new column starts in its natural order. */
export function nextSort(current: Sort, key: string, rows: Row[]): Sort {
  if (key === current.key) return { key, direction: current.direction === 1 ? -1 : 1 }
  // Text and costs read best ascending; scores read best descending.
  const ascending = typeof rows[0]?.[key] === 'string' || key in COSTS
  return { key, direction: ascending ? 1 : -1 }
}
