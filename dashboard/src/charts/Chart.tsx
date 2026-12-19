import { BarChart, CustomChart, LineChart, ScatterChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import * as echarts from 'echarts/core'
import { LabelLayout } from 'echarts/features'
import { CanvasRenderer } from 'echarts/renderers'
import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from './theme'

echarts.use([BarChart, ScatterChart, CustomChart, LineChart, GridComponent, TooltipComponent, CanvasRenderer, LabelLayout])

interface Props {
  /** Builds the option for the current pixel width (some labels shorten on small screens). */
  build: (width: number) => echarts.EChartsCoreOption
  /** Called with the clicked data index and series index. */
  onPick?: (dataIndex: number, seriesIndex: number) => void
  height: number
  label: string
}

/** One ECharts canvas. The instance lives as long as the component. */
export function Chart({ build, onPick, height, label }: Props) {
  const node = useRef<HTMLDivElement>(null)
  const chart = useRef<echarts.ECharts | null>(null)
  const buildRef = useRef(build)
  const pickRef = useRef(onPick)

  useEffect(() => {
    pickRef.current = onPick
  }, [onPick])

  useEffect(() => {
    const host = node.current!
    const instance = echarts.init(host, null, { renderer: 'canvas', devicePixelRatio: Math.min(devicePixelRatio, 2) })
    chart.current = instance
    instance.on('click', event => pickRef.current?.(event.dataIndex, event.seriesIndex ?? 0))
    let width = host.clientWidth
    const resize = new ResizeObserver(() => {
      instance.resize()
      if (host.clientWidth !== width) {
        width = host.clientWidth
        // Width-dependent labels: rebuild without replaying the entry animation.
        instance.setOption({ ...buildRef.current(width), animation: false }, { notMerge: true })
      }
    })
    resize.observe(host)
    return () => {
      resize.disconnect()
      instance.dispose()
      chart.current = null
    }
  }, [])

  useEffect(() => {
    buildRef.current = build
    const instance = chart.current
    if (!instance) return
    const reduced = prefersReducedMotion()
    instance.setOption(
      {
        animation: !reduced,
        animationDuration: 240,
        animationDurationUpdate: 240,
        animationEasing: 'cubicOut',
        animationEasingUpdate: 'cubicOut',
        ...build(node.current!.clientWidth),
      },
      { notMerge: true },
    )
  }, [build])

  return (
    <div
      ref={node}
      className="chart"
      style={{ height }}
      role="img"
      aria-label={label}
    />
  )
}
