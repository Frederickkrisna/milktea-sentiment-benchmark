import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { prefersReducedMotion } from '../charts/theme'
import { Chart } from '../charts/Chart'
import { Icon } from '../components/Icon'
import type { Aspect, Polarity } from '../lib/domain'
import type { Results } from '../lib/types'
import type { View } from '../lib/views'
import { EXTRA_FIELDS, type Options, SERIES_CHOICES } from './config'
import { downloadCsv } from './csv'
import { DataTable } from './DataTable'
import { loadExtensions } from './extensions'
import { type Controls, enterView, type Extension, initialControls, type Legend, type Slot, type ViewContext, type ViewModel } from './model'
import { effectiveSort, nextSort, type Sort, sortRows, UNSORTED } from './sorting'
import { Tabs } from './Tabs'
import { agreementView } from './views/agreement'
import { costView } from './views/cost'
import { errorsView } from './views/errors'
import { performanceView } from './views/performance'
import { sentimentView } from './views/sentiment'
import { variantsView } from './views/variants'
import './Workspace.css'

const RENDER: Record<View, (ctx: ViewContext) => ViewModel> = {
  performance: performanceView,
  sentiment: sentimentView,
  errors: errorsView,
  cost: costView,
  variants: variantsView,
  agreement: agreementView,
}

export interface ViewRequest {
  view: View
  /** Increments on every request, so asking for the current view resets it too. */
  seq: number
}

interface Props {
  db: Results
  request: ViewRequest
  onRequest: (view: View) => void
}

const PANEL_ID = 'workspace-panel'

/**
 * Switching views swaps every figure at once. A short rise with a light stagger shows that the
 * content changed without slowing down repeated switching: under 250 ms, transform and opacity only.
 */
function useViewEntrance(mode: View) {
  const panel = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const root = panel.current
    if (!root || prefersReducedMotion()) return
    const parts = root.querySelectorAll<HTMLElement>('.tile, .figure, .table-block')
    const animations = [...parts].map((part, i) =>
      part.animate(
        [
          { opacity: 0, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 200, delay: Math.min(i, 6) * 24, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' },
      ),
    )
    return () => animations.forEach(a => a.cancel())
  }, [mode])
  return panel
}

export function Workspace({ db, request, onRequest }: Props) {
  const defaultModel = db.summary.at(-1)!.model
  const [controls, setControls] = useState<Controls>(() => initialControls(defaultModel))
  const [sort, setSort] = useState<Sort>(UNSORTED)
  const [extensions, setExtensions] = useState<Extension[] | null>(null)
  const [loadingExtra, setLoadingExtra] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  /** Any explicit control change resets the table to its default order. */
  const update = useCallback((change: (c: Controls) => Controls, resetSort = true) => {
    setControls(change)
    if (resetSort) setSort(UNSORTED)
    setNotice(null)
  }, [])

  // Header links and tabs both go through the view request. A new request is
  // applied while rendering, so the view switches without an extra effect pass.
  const [seenRequest, setSeenRequest] = useState(request.seq)
  if (request.seq !== seenRequest) {
    setSeenRequest(request.seq)
    setControls(c => enterView(c, request.view))
    setSort(UNSORTED)
    setNotice(null)
  }

  const ctx: ViewContext = useMemo(
    () => ({
      db,
      extensions,
      c: controls,
      metricLabel: controls.metrics[controls.metric],
      // Chart and table selections keep the current sort, as in the original.
      choose: row => update(c => ({ ...c, model: row.model }), false),
      setFilter: value => update(c => ({ ...c, filter: value }), false),
      pickCell: (aspect: Aspect, label: Polarity) => update(c => ({ ...c, filter: aspect, activeLabel: label }), false),
    }),
    [db, extensions, controls, update],
  )
  const vm = useMemo(() => RENDER[controls.mode](ctx), [ctx, controls.mode])
  const panel = useViewEntrance(controls.mode)
  const shownSort = effectiveSort(sort, vm.table)
  const rows = sortRows(vm.table.rows, shownSort)

  async function chooseSeries(value: string) {
    if (value === 'base') return update(c => ({ ...enterView(c, 'variants'), series: 'base' }))
    update(c => ({ ...c, series: 'extra' }))
    let data = extensions
    if (!data) {
      setLoadingExtra(true)
      try {
        data = await loadExtensions()
        setExtensions(data)
      } catch {
        setControls(c => (c.mode === 'variants' && c.series === 'extra' ? { ...c, series: 'base' } : c))
        setNotice('Data F–L belum tersedia. Grafik tetap menampilkan ablasi A–E.')
        return
      } finally {
        setLoadingExtra(false)
      }
    }
    const loaded = data
    update(c =>
      c.mode !== 'variants' || c.series !== 'extra'
        ? c
        : {
            ...c,
            metrics: EXTRA_FIELDS,
            metric: 'f1_macro',
            filters: Object.fromEntries(loaded.map(r => [r.stage, r.desc])),
            filter: 'J',
          },
    )
  }

  function exportCsv() {
    const { mode, filter, model } = controls
    const name = ['milktea-sentiment-benchmark', mode, filter, mode === 'sentiment' ? model.slice(0, 3) : '']
      .filter(Boolean)
      .join('-')
    downloadCsv(name + '.csv', vm.table.columns, rows)
  }

  const showModel = controls.mode !== 'variants' && controls.mode !== 'agreement'
  const tallB = controls.mode === 'cost'

  return (
    <div className="workspace">
      <div className="workspace__toolbar">
        <Tabs active={controls.mode} onSelect={onRequest} panelId={PANEL_ID} />
        <div className="workspace__controls">
          {showModel && (
            <Select
              label="Model pilihan"
              value={controls.model}
              options={Object.fromEntries(db.summary.map(d => [d.model, d.model]))}
              onChange={v => update(c => ({ ...c, model: v }), false)}
            />
          )}
          {controls.mode === 'variants' && (
            <Select
              label="Kelompok uji"
              value={controls.series}
              options={loadingExtra ? { ...SERIES_CHOICES, extra: 'Memuat eksplorasi…' } : SERIES_CHOICES}
              onChange={chooseSeries}
            />
          )}
          <Select
            label="Ukuran"
            value={controls.metric}
            options={controls.metrics}
            onChange={v => update(c => ({ ...c, metric: v }))}
          />
          <Select
            label={controls.filterName}
            value={controls.filter}
            options={controls.filters}
            onChange={v => update(c => ({ ...c, filter: v }))}
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm workspace__reset"
            onClick={() => update(c => enterView({ ...c, model: defaultModel }, c.mode, true))}
          >
            <Icon name="refresh" />
            Atur ulang
          </button>
        </div>
      </div>

      <div ref={panel} id={PANEL_ID} role="tabpanel" aria-labelledby={'tab-' + controls.mode} className="workspace__panel">
        <dl className="tiles" aria-live="polite">
          {vm.tiles.map(([label, value]) => (
            <div key={label} className="tile">
              <dt>{label}</dt>
              <dd className="tnum">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="figures">
          <Figure title={vm.titleA} note={notice ?? vm.noteA} legend={vm.legendA} slot={vm.vizA} height={391} />
          <Figure title={vm.titleB} note={vm.noteB} legend={vm.legendB} slot={vm.vizB} height={tallB ? 345 : 260}>
            <p className="insight">{vm.insight}</p>
          </Figure>
        </div>

        <section className="table-block" aria-labelledby="table-title">
          <header className="table-block__head">
            <div>
              <h3 id="table-title">{vm.table.title}</h3>
              <p>{rows.length} baris · Pilih judul kolom untuk mengurutkan</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}>
              <Icon name="download" />
              Unduh CSV
            </button>
          </header>
          <DataTable
            columns={vm.table.columns}
            rows={rows}
            sort={shownSort}
            highlight={vm.table.highlight}
            onSort={key => setSort(nextSort(shownSort, key, rows))}
            onPick={vm.table.onPick}
          />
        </section>

        <details className="explain">
          <summary>Bagaimana angka ini dihitung?</summary>
          <p>{vm.explain}</p>
        </details>
      </div>
    </div>
  )
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Options
  onChange: (value: string) => void
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <select className="select" value={value} onChange={event => onChange(event.target.value)}>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  )
}

function Figure({
  title,
  note,
  legend,
  slot,
  height,
  children,
}: {
  title: string
  note: string
  legend?: Legend
  slot: Slot
  height: number
  children?: ReactNode
}) {
  return (
    <figure className="figure">
      <figcaption>
        <h3>{title}</h3>
        <p>{note}</p>
      </figcaption>
      {slot.kind === 'chart' ? (
        <Chart build={slot.build} onPick={slot.onPick} height={height} label={slot.label} />
      ) : (
        <div className="figure__node" style={{ minHeight: height }}>
          {slot.node}
        </div>
      )}
      {legend && <LegendRow legend={legend} />}
      {children}
    </figure>
  )
}

function LegendRow({ legend }: { legend: Legend }) {
  if (typeof legend === 'string') return <p className="legend legend--text">{legend}</p>
  return (
    <ul className="legend">
      {legend.map(item => (
        <li key={item.label}>
          <i
            className={item.ring ? 'legend__ring' : 'legend__swatch'}
            style={item.ring ? { borderColor: item.color } : { background: item.color }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

