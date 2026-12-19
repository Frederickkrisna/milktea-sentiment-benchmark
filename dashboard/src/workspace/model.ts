import type { EChartsCoreOption } from 'echarts/core'
import type { ReactNode } from 'react'
import type { Aspect, Polarity } from '../lib/domain'
import type { ExtensionRow, Results } from '../lib/types'
import type { View } from '../lib/views'
import { ASPECT_VIEWS, FIRST_ASPECT, type Options, SETUP } from './config'

/** Everything the user can set in the workspace toolbar. */
export interface Controls {
  mode: View
  model: string
  metric: string
  metrics: Options
  filter: string
  filters: Options
  filterName: string
  /** Variants view only: ablation A–E or exploratory F–L. */
  series: 'base' | 'extra'
  /** Sentiment view only: the selected polarity cell. */
  activeLabel: Polarity
}

/** Switch view. Aspect views keep the aspect chosen in the previous aspect view. */
export function enterView(previous: Controls, next: View, reset = false): Controls {
  const keepAspect = !reset && ASPECT_VIEWS.includes(previous.mode) ? previous.filter : null
  const setup = SETUP[next]
  return {
    ...previous,
    mode: next,
    activeLabel: 'CAMPURAN',
    series: 'base',
    metrics: setup.metrics,
    metric: setup.metric,
    filters: setup.filters,
    filterName: setup.filterName,
    filter: setup.filter ?? keepAspect ?? FIRST_ASPECT,
  }
}

export function initialControls(model: string): Controls {
  const blank = { mode: 'performance', model } as Controls
  return enterView(blank, 'performance', true)
}

export interface Column {
  key: string
  title: string
  /** Decimals when formatting; 4 by default. */
  precision?: number
}

export type Row = Record<string, unknown>

export interface TableSpec {
  title: string
  rows: Row[]
  columns: Column[]
  /** Value of the first column that marks the highlighted row. */
  highlight: string
  onPick?: (row: Row) => void
  /** Default sort column and direction when the current one is not in this table. */
  order: string
  direction?: 1 | -1
}

export interface LegendItem {
  label: string
  color: string
  /** Draw as a ring (the selected model in the scatter plot). */
  ring?: boolean
}

export type Legend = LegendItem[] | string

export type Slot =
  | { kind: 'chart'; build: (width: number) => EChartsCoreOption; onPick?: (index: number, series: number) => void; label: string }
  | { kind: 'node'; node: ReactNode }

export interface ViewModel {
  titleA: string
  noteA: string
  titleB: string
  noteB: string
  tiles: [string, string][]
  insight: ReactNode
  explain: string
  legendA?: Legend
  legendB?: Legend
  vizA: Slot
  vizB: Slot
  table: TableSpec
}

export interface Extension extends ExtensionRow {
  desc: string
}

/** What a view function receives. Callbacks update controls without resetting table sort. */
export interface ViewContext {
  db: Results
  extensions: Extension[] | null
  c: Controls
  metricLabel: string
  choose: (row: { model: string }) => void
  setFilter: (value: string) => void
  pickCell: (aspect: Aspect, label: Polarity) => void
}
