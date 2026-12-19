import type { Column, Row } from './model'

const cell = (value: unknown) => '"' + String(value).replaceAll('"', '""') + '"'

/**
 * Download the table as shown: same columns, filter and order, raw values.
 * UTF-8 with BOM and CRLF so spreadsheet apps on Windows open it correctly.
 */
export function downloadCsv(filename: string, columns: Column[], rows: Row[]) {
  const lines = [columns.map(c => c.title), ...rows.map(row => columns.map(c => row[c.key]))]
  const text = '﻿' + lines.map(line => line.map(cell).join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 2000)
}
