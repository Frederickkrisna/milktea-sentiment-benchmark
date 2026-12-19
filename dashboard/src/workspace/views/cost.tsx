import { rank, scatter } from '../../charts/builders'
import { ink2, SERIES } from '../../charts/theme'
import { modelId } from '../../lib/domain'
import { fmt } from '../../lib/format'
import type { SummaryRow } from '../../lib/types'
import { COSTS, UNITS } from '../config'
import type { ViewContext, ViewModel } from '../model'
import { Tip } from '../Tip'

const EXPLAIN =
  'Perhitungan CBI membagi sisa bobot setelah F1 mikro secara merata pada efisiensi waktu latih, inferensi, serta jumlah puncak RAM dan memori GPU. Biaya diubah dengan log(1 + biaya) lalu dinormalisasi terhadap 11 model. Waktu inferensi berasal dari pemrosesan berkelompok, bukan waktu tunggu aplikasi. GPU nol berarti tidak ada alokasi tensor GPU yang diukur.'

type CostKey = 'infer_ms' | 'fit_s' | 'ram_mib' | 'gpu_mib'
type WeightKey = 'cbi_50' | 'cbi' | 'cbi_90'

/** Biaya komputasi: cost against micro-F1, and the cost-benefit index ranking. */
export function costView({ db, c, choose }: ViewContext): ViewModel {
  const k = c.metric as CostKey
  const weight = c.filter as WeightKey
  const rows = db.summary.slice().sort((a, b) => b[weight] - a[weight])
  const r = rows.find(d => d.model === c.model)!
  const unit = UNITS[k]
  const m = modelId(r.model)
  const log = k === 'infer_ms' || k === 'fit_s'

  return {
    titleA: 'F1 mikro dan ' + COSTS[k].toLowerCase(),
    noteA:
      'Sumbu mendatar menunjukkan biaya' + (log ? ' pada skala logaritmik' : '') + '. Pilih titik untuk membandingkan model.',
    titleB: 'Peringkat indeks biaya dan manfaat',
    noteB: 'Indeks lebih tinggi menunjukkan kombinasi mutu dan efisiensi yang lebih baik.',
    tiles: [
      [m + ' · F1 mikro', fmt(r.f1_micro)],
      [COSTS[k], fmt(r[k], 2)],
      ['Indeks CBI', fmt(r[weight])],
      ['Peringkat CBI', rows.indexOf(r) + 1 + ' / 11'],
    ],
    insight: (
      <Tip lead={modelId(rows[0].model) + ' memimpin indeks'}>
        {'dengan skor ' + fmt(rows[0][weight]) + '. ' + m + ' memerlukan ' + fmt(r[k], 3) + ' ' + unit + ' untuk ukuran terpilih.'}
      </Tip>
    ),
    explain: EXPLAIN,
    legendA: [
      { label: 'ML klasik', color: SERIES[0] },
      { label: 'Transformer', color: SERIES[1] },
      { label: 'Pilihan', color: ink2, ring: true },
    ],
    vizA: {
      kind: 'chart',
      label: 'F1 mikro terhadap ' + COSTS[k].toLowerCase() + ' untuk 11 model',
      build: width => scatter(db.summary, k, unit, c.model, width),
      onPick: i => choose(db.summary[i]),
    },
    vizB: {
      kind: 'chart',
      label: 'Peringkat indeks biaya dan manfaat',
      build: width => rank(rows as (SummaryRow & Record<string, unknown>)[], { field: weight, choice: c.model, short: false }, width),
      onPick: i => choose(rows[i]),
    },
    table: {
      title: 'Biaya dan efisiensi',
      rows: rows as unknown as Record<string, unknown>[],
      columns: [
        { key: 'model', title: 'Model' },
        { key: 'f1_micro', title: 'F1 mikro' },
        ...Object.entries(COSTS).map(([key, title]) => ({ key, title, precision: 3 })),
        { key: 'cbi_50', title: 'CBI 50%' },
        { key: 'cbi', title: 'CBI 70%' },
        { key: 'cbi_90', title: 'CBI 90%' },
      ],
      highlight: c.model,
      onPick: row => choose(row as { model: string }),
      order: weight,
    },
  }
}
