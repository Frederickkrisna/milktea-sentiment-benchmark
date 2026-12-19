/**
 * Option builders for the four chart forms of the dashboard. Each one is a
 * port of client/chart.js from the original project: same data mapping, axis
 * ranges, labels and tooltips. Only the visual styling is new.
 */
import type { EChartsCoreOption } from 'echarts/core'
import { accent, FONT, grid, ink, ink2, ink3, muted, SERIES, surface } from './theme'

/** Chart number format: fixed decimals with id-ID separators (default 3). */
const num = (n: number, d = 3) => n.toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: d })
const tick = (v: number) => v.toLocaleString('id-ID', { maximumFractionDigits: 3 })

interface TooltipParam {
  dataIndex: number
  seriesIndex: number
  value: number | number[]
  name: string
}

const axis = {
  axisTick: { show: false },
  axisLine: { show: false },
  axisLabel: { color: ink3, fontFamily: FONT, fontSize: 12 },
  splitLine: { lineStyle: { color: grid } },
}
const valueAxis = {
  ...axis,
  type: 'value',
  min: 0,
  splitNumber: 4,
  axisLabel: { ...axis.axisLabel, formatter: tick, hideOverlap: true },
}
const categoryAxis = (names: string[]) => ({
  ...axis,
  type: 'category',
  data: names,
  splitLine: { show: false },
  axisLabel: { ...axis.axisLabel, interval: 0, color: ink2 },
})

/** Shared defaults; `tip` becomes the tooltip formatter. */
export function withDefaults(spec: EChartsCoreOption & { tip?: (p: TooltipParam) => string }): EChartsCoreOption {
  const { tip, ...rest } = spec
  return {
    color: [...SERIES],
    textStyle: { fontFamily: FONT, color: ink },
    tooltip: {
      show: true,
      trigger: 'item',
      confine: true,
      backgroundColor: ink,
      borderWidth: 0,
      padding: [8, 12],
      textStyle: { fontFamily: FONT, fontSize: 12, color: surface, lineHeight: 18 },
      formatter: tip,
      transitionDuration: 0,
      renderMode: 'richText',
    },
    ...rest,
  }
}

/* Ranking: horizontal bars, selected model in the accent, optional 95% CI whiskers. */

export interface RankOptions<T> {
  field: keyof T & string
  choice: string
  interval?: boolean
  decimal?: number
  short?: boolean
}

export function rank<T extends { model: string; low?: number; high?: number }>(
  rows: T[],
  { field, choice, interval = false, decimal = 4, short = false }: RankOptions<T>,
  width: number,
): EChartsCoreOption {
  const small = width < 460
  const labels = rows.map(d => d.model)
  const values = rows.map(d => d[field] as number)
  const series: object[] = [
    {
      type: 'bar',
      barMaxWidth: 14,
      barMinHeight: 1,
      label: {
        show: true,
        position: 'right',
        distance: interval ? 18 : 6,
        color: ink2,
        fontFamily: FONT,
        fontSize: 12,
        formatter: (p: TooltipParam) => num(p.value as number, decimal),
      },
      data: rows.map(d => ({
        value: d[field],
        itemStyle: { color: choice === d.model ? accent : muted, borderRadius: [0, 4, 4, 0] },
      })),
    },
  ]
  if (interval) {
    series.push({
      type: 'custom',
      silent: true,
      z: 6,
      encode: { x: [0, 1], y: 2 },
      data: rows.map((r, i) => [r.low, r.high, i]),
      renderItem(_: unknown, api: { value: (i: number) => number; coord: (v: number[]) => number[] }) {
        const [x, y] = api.coord([api.value(0), api.value(2)])
        const right = api.coord([api.value(1), api.value(2)])[0]
        const line = (x1: number, y1: number, x2: number, y2: number) => ({
          type: 'line',
          shape: { x1, y1, x2, y2 },
          style: { stroke: ink, lineWidth: 1.5 },
        })
        return { type: 'group', children: [line(x, y, right, y), line(x, y - 4, x, y + 4), line(right, y - 4, right, y + 4)] }
      },
    })
  }
  const top = Math.max(...rows.map(d => (interval ? (d.high ?? 0) : (d[field] as number))))
  return withDefaults({
    grid: { top: 2, bottom: 28, left: 0, right: interval ? 65 : 55, containLabel: true, outerBoundsMode: 'none' },
    xAxis: { ...valueAxis, max: top * 1.025 || 1, axisLabel: { ...valueAxis.axisLabel, showMaxLabel: false } },
    yAxis: {
      ...categoryAxis(labels),
      inverse: true,
      axisLabel: {
        ...axis.axisLabel,
        interval: 0,
        color: ink2,
        formatter: (v: string) =>
          small && !short ? v.split(' ')[0] : v.replace('IndoBERT P2 + AspectGate', 'AspectGate').replace('TF-IDF + ', ''),
      },
    },
    series,
    tip: p =>
      labels[p.dataIndex] +
      '\n' +
      num(values[p.dataIndex], decimal) +
      (interval ? '\nIK 95%  ' + num(rows[p.dataIndex].low!, 4) + ' – ' + num(rows[p.dataIndex].high!, 4) : ''),
  })
}

/* Grouped or stacked bars, vertical or horizontal. */

export interface BarOptions {
  decimal?: number
  stack?: boolean
  horizontal?: boolean
  percent?: boolean
}

export function bars(
  names: string[],
  series: [string, number[]][],
  { decimal = 3, stack = false, horizontal = false, percent = false }: BarOptions = {},
): EChartsCoreOption {
  const values = { ...valueAxis, max: percent ? 1 : undefined }
  const cats = { ...categoryAxis(names), inverse: horizontal }
  const radius = stack ? 0 : horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]
  return withDefaults({
    grid: { left: 0, right: 16, bottom: 4, top: 8, containLabel: true, outerBoundsMode: 'none' },
    xAxis: horizontal ? values : cats,
    yAxis: horizontal ? cats : values,
    series: series.map(([name, data], i) => ({
      name,
      type: 'bar',
      barMaxWidth: 28,
      barGap: '12%',
      data,
      // A thin surface-coloured edge separates stacked segments and neighbours.
      itemStyle: { color: SERIES[i], borderRadius: radius, borderColor: surface, borderWidth: stack ? 1 : 0 },
      stack: stack ? 'total' : undefined,
    })),
    tip: p => names[p.dataIndex] + '\n' + series.map(([name, d]) => name + '  ' + num(d[p.dataIndex], decimal)).join('\n'),
  })
}

/* Five folds as a line, so the spread across test folds is visible. */

export function folds<T extends { fold: number; n_test: number; n_exact: number }>(
  rows: T[],
  field: keyof T & string,
  name: string,
): EChartsCoreOption {
  const values = rows.map(d => d[field] as number)
  return withDefaults({
    grid: { top: 27, left: 0, right: 10, bottom: 4, containLabel: true, outerBoundsMode: 'none' },
    xAxis: categoryAxis(rows.map(d => 'L' + d.fold)),
    yAxis: {
      ...valueAxis,
      interval: 0.05,
      min: Math.max(0, Math.floor((Math.min(...values) - 0.015) * 20) / 20),
      max: Math.min(1, Math.ceil((Math.max(...values) + 0.02) * 20) / 20),
    },
    series: [
      {
        type: 'line',
        data: values,
        symbol: 'circle',
        symbolSize: 9,
        lineStyle: { width: 2, color: SERIES[0] },
        itemStyle: { color: SERIES[0], borderColor: surface, borderWidth: 2 },
        label: { show: true, position: 'top', color: ink2, fontFamily: FONT, formatter: (p: TooltipParam) => num(p.value as number) },
      },
    ],
    tip: p =>
      'Lipatan ' +
      rows[p.dataIndex].fold +
      ' · ' +
      (field === 'exact' ? rows[p.dataIndex].n_exact : rows[p.dataIndex].n_test) +
      ' ulasan\n' +
      name +
      '  ' +
      num(p.value as number, 4),
  })
}

/* Cost against micro-F1. The selected model is larger with an ink ring. */

// Label placement per model (in M01..M11 order) avoids overlaps, as in the original.
const SCATTER_LABELS = ['left', 'top', 'bottom', 'top', 'top', 'top', 'bottom', 'right', 'top', 'top', 'bottom']
const SCATTER_SMALL_LABELS = [1, 3, 4, 5, 8, 9]

export function scatter<T extends { model: string; f1_micro: number }>(
  rows: T[],
  field: keyof T & string,
  unit: string,
  choice: string,
  width: number,
): EChartsCoreOption {
  const small = width < 390
  const log = field === 'fit_s' || field === 'infer_ms'
  const xs = rows.map(d => d[field] as number)
  return withDefaults({
    grid: { top: 24, left: 0, right: 24, bottom: 14, containLabel: true, outerBoundsMode: 'none' },
    xAxis: {
      ...valueAxis,
      type: log ? 'log' : 'value',
      logBase: 2,
      min: log ? 0.25 : 0,
      max: log ? (field === 'fit_s' ? 64 : 4) : Math.max(...xs) * 1.1,
      axisLabel: { ...valueAxis.axisLabel, showMaxLabel: log },
    },
    yAxis: { ...valueAxis, min: 0.6, max: 0.8, interval: 0.05 },
    series: [
      {
        type: 'scatter',
        symbolSize: (_: unknown, p: TooltipParam) => (rows[p.dataIndex].model === choice ? 16 : 11),
        label: {
          show: true,
          color: ink2,
          fontFamily: FONT,
          position: 'top',
          formatter: (p: TooltipParam) => p.name.slice(0, 3),
          fontSize: small ? 10 : 12,
        },
        labelLayout: { hideOverlap: true },
        data: rows.map((d, i) => {
          const picked = d.model === choice
          return {
            name: d.model,
            value: [d[field], d.f1_micro],
            label: {
              show: !small || picked || SCATTER_SMALL_LABELS.includes(i),
              position: SCATTER_LABELS[i],
              color: picked ? ink : ink2,
              fontWeight: picked ? 600 : 400,
            },
            itemStyle: {
              color: d.model.slice(0, 3) < 'M06' ? SERIES[0] : SERIES[1],
              borderColor: picked ? ink : surface,
              borderWidth: picked ? 2.5 : 1.5,
            },
            z: picked ? 3 : 2,
          }
        }),
      },
    ],
    tip: p => p.name + '\nF1 mikro  ' + num((p.value as number[])[1], 4) + '\n' + num((p.value as number[])[0]) + ' ' + unit,
  })
}
