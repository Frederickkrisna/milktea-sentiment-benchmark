import { fmt } from '../lib/format'
import type { Column, Row } from './model'
import type { Sort } from './sorting'

interface Props {
  columns: Column[]
  rows: Row[]
  sort: Sort
  highlight: string
  onSort: (key: string) => void
  onPick?: (row: Row) => void
}

/** Sortable table. The first cell of each row selects it when onPick is given. */
export function DataTable({ columns, rows, sort, highlight, onSort, onPick }: Props) {
  const keyField = columns[0].key
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabel data, dapat digeser">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(({ key, title }) => {
              const active = key === sort.key
              return (
                <th
                  key={key}
                  scope="col"
                  aria-sort={!active ? 'none' : sort.direction > 0 ? 'ascending' : 'descending'}
                >
                  <button type="button" onClick={() => onSort(key)}>
                    {title}
                    <span className="data-table__arrow" aria-hidden="true">
                      {active ? (sort.direction > 0 ? '↑' : '↓') : ''}
                    </span>
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => {
            const id = String(row[keyField])
            const on = id === highlight
            return (
              <tr key={id} className={on ? 'is-active' : undefined}>
                {columns.map(({ key, precision }, j) => {
                  const value = fmt(row[key], precision ?? 4)
                  if (j === 0 && onPick) {
                    return (
                      <th key={key} scope="row">
                        <button type="button" aria-pressed={on} onClick={() => onPick(row)}>
                          {value}
                        </button>
                      </th>
                    )
                  }
                  return <td key={key}>{value}</td>
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
