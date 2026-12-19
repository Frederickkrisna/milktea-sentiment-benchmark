import { useEffect, useRef } from 'react'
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

/**
 * Marks the frame when columns are hidden past either edge, so a fade hints that the table scrolls.
 * Written straight to data attributes: scrolling should not re-render the rows.
 */
function useScrollEdges() {
  const frame = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = scroller.current!
    const update = () => {
      const max = box.scrollWidth - box.clientWidth
      frame.current!.toggleAttribute('data-more-left', box.scrollLeft > 1)
      frame.current!.toggleAttribute('data-more-right', box.scrollLeft < max - 1)
    }
    update()
    box.addEventListener('scroll', update, { passive: true })
    const resize = new ResizeObserver(update)
    resize.observe(box)
    resize.observe(box.firstElementChild!)
    return () => {
      box.removeEventListener('scroll', update)
      resize.disconnect()
    }
  }, [])
  return { frame, scroller }
}

/** Sortable table. The first cell of each row selects it when onPick is given. */
export function DataTable({ columns, rows, sort, highlight, onSort, onPick }: Props) {
  const keyField = columns[0].key
  const { frame, scroller } = useScrollEdges()
  return (
    <div ref={frame} className="table-frame">
      <div ref={scroller} className="table-scroll" tabIndex={0} role="region" aria-label="Tabel data, dapat digeser">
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
    </div>
  )
}
