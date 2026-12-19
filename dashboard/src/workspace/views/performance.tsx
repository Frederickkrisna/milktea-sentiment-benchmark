import { bars, folds, rank } from '../../charts/builders'
import { modelId } from '../../lib/domain'
import { fmt, ints } from '../../lib/format'
import type { BootstrapRow, ScoreRow } from '../../lib/types'
import { FIELDS, SCOPE } from '../config'
import type { Column, ViewContext, ViewModel } from '../model'
import { Tip } from '../Tip'

type Ranked = ScoreRow & Partial<BootstrapRow> & { model: string } & Record<string, unknown>

const EXPLAIN =
  'Skor dihitung dari gabungan prediksi uji. F1 mikro memakai seluruh pasangan aktif. F1 makro merata-ratakan pasangan dengan dukungan acuan. F1 aspek mengabaikan polaritas. Cocok penuh hanya memakai ulasan dengan enam label sah. Selang F1 mikro dan selisih berpasangan dihitung dari 5.000 pengambilan sampel ulang. Subkelompok dapat bertumpang tindih. M11 di sini memakai varian E.'

/** Kinerja: ranking by the chosen score, with folds or error counts for the selected model. */
export function performanceView({ db, c, choose }: ViewContext): ViewModel {
  const k = c.metric
  const group = c.filter
  const full = group === 'all'
  // The 95% interval exists only for micro-F1 over all reviews.
  const ci = full && k === 'f1_micro'

  const source = full ? db.summary : db.subsets.filter(d => d.scope === group)
  const rows = source
    .map(r => ({ ...r, ...(full ? db.bootstrap.find(b => b.model === r.model) : {}) }) as Ranked)
    .sort((a, b) => (b[k] as number) - (a[k] as number))
  const r = rows.find(row => row.model === c.model)!
  const leader = rows[0]
  const m = modelId(r.model)
  const value = (row: Ranked) => row[k] as number

  let insight
  if (ci) {
    // For M11 itself the paired difference is shown against M10.
    const cmp = m === 'M11' ? rows.find(x => modelId(x.model) === 'M10')! : r
    insight = (
      <>
        <Tip lead={modelId(leader.model) + ' memimpin'}>{'dengan ' + FIELDS[k] + ' ' + fmt(value(leader)) + '. '}</Tip>
        <Tip lead={'Selisih M11 terhadap ' + modelId(cmp.model)}>
          {fmt(cmp.delta_M11) + ' (IK 95% ' + fmt(cmp.delta_low) + ' hingga ' + fmt(cmp.delta_high) + '). '}
        </Tip>
        {cmp.delta_low! <= 0 && cmp.delta_high! >= 0 ? 'Interval mencakup nol.' : ''}
      </>
    )
  } else {
    insight = (
      <>
        <Tip lead={modelId(leader.model) + ' memimpin'}>{'dengan ' + FIELDS[k] + ' ' + fmt(value(leader)) + '. '}</Tip>
        {m + ' memiliki ' + ints(r.tp) + ' pasangan benar dari ' + ints(r.tp + r.fn) + ' dalam acuan.'}
      </>
    )
  }

  const columns: Column[] = [
    { key: 'model', title: 'Model' },
    ...Object.entries(FIELDS).map(([key, title]) => ({ key, title })),
    { key: 'n_exact', title: 'Ulasan lengkap', precision: 0 },
    { key: 'tp', title: 'Benar', precision: 0 },
    { key: 'fp', title: 'Positif palsu', precision: 0 },
    { key: 'fn', title: 'Terlewat', precision: 0 },
    ...(full
      ? [
          { key: 'low', title: 'IK mikro bawah' },
          { key: 'high', title: 'IK mikro atas' },
        ]
      : []),
  ]

  const errorNames = ['Benar', 'Positif palsu', 'Terlewat']
  const foldRows = db.folds.filter(d => d.model === c.model).sort((a, b) => a.fold - b.fold)

  return {
    titleA: 'Peringkat ' + FIELDS[k],
    noteA: (ci ? 'Garis hitam menunjukkan interval kepercayaan 95%. ' : '') + 'Pilih batang untuk melihat rincian.',
    titleB: full ? 'Lima lipatan · ' + m : 'Kesalahan pasangan · ' + m,
    noteB: full
      ? FIELDS[k] + ' untuk tiap lipatan uji. Garis menghubungkan lima pengukuran terpisah.'
      : 'Jumlah keputusan pada ' + SCOPE[group].toLowerCase() + '.',
    tiles: [
      [m + ' · ' + FIELDS[k], fmt(value(r))],
      ['Peringkat', 1 + rows.filter(x => value(x) > value(r)).length + ' / ' + rows.length],
      [k === 'exact' ? 'Ulasan lengkap' : 'Ulasan', ints(k === 'exact' ? r.n_exact : r.n)],
      ['Pasangan acuan', ints(r.tp + r.fn)],
    ],
    insight,
    explain: EXPLAIN,
    vizA: {
      kind: 'chart',
      label: 'Peringkat ' + FIELDS[k] + ' untuk 11 model',
      build: width => rank(rows, { field: k, choice: c.model, interval: ci }, width),
      onPick: i => choose(rows[i]),
    },
    vizB: full
      ? {
          kind: 'chart',
          label: FIELDS[k] + ' ' + m + ' pada lima lipatan uji',
          build: () => folds(foldRows, k as keyof (typeof foldRows)[number] & string, FIELDS[k]),
        }
      : {
          kind: 'chart',
          label: 'Jumlah benar, positif palsu, dan terlewat untuk ' + m,
          build: () => bars(errorNames, [['Pasangan', [r.tp, r.fp, r.fn]]], { decimal: 0, horizontal: true }),
        },
    table: {
      title: 'Rincian kinerja · ' + SCOPE[group],
      rows,
      columns,
      highlight: c.model,
      onPick: row => choose(row as { model: string }),
      order: k,
    },
  }
}
