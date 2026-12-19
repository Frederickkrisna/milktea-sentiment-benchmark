import { bars } from '../../charts/builders'
import { LABELS, POLARITY, STATE_NAMES, stateName } from '../../lib/domain'
import { fmt, ints } from '../../lib/format'
import { EXTRA_FIELDS, EXTRA_NAMES, STAGE_ORDER, VARIANTS } from '../config'
import { legend } from '../legend'
import type { ViewContext, ViewModel } from '../model'
import { Tip } from '../Tip'

const EXPLAIN_BASE =
  'Varian B memasukkan nama aspek. C mengoreksi skor polaritas dari B dengan frekuensi kelas data latih. D menambahkan bobot pelatihan pada B. E mengoreksi skor D. Hasil bersifat eksploratif dan kelima varian tidak menambah jumlah 11 model utama. Temuan benar menuntut aspek dan polaritas tepat.'

const EXPLAIN_EXTRA =
  'Eksperimen F–L mengeksplorasi perubahan pada AspectGate setelah evaluasi utama. Hasilnya terpisah dari perbandingan 11 model dan ablasi A–E. F1 makro label langka memakai pasangan dengan kurang dari 20 contoh acuan. Selisih selalu menggunakan F1 makro varian dikurangi F1 makro C. L masih bersifat sementara.'

/** Eksperimen M11: ablation A–E by default, exploratory F–L once loaded. */
export function variantsView(ctx: ViewContext): ViewModel {
  const { c, extensions } = ctx
  if (c.series === 'extra' && extensions && EXTRA_NAMES[c.filter]) return exploratoryView(ctx)
  return ablationView(ctx)
}

function ablationView({ db, c, metricLabel, setFilter }: ViewContext): ViewModel {
  const k = c.metric
  const i = Number(c.filter)
  const data = STAGE_ORDER.map((stage, j) => ({ ...db.ablation.find(d => d.stage === stage)!, desc: VARIANTS[j] }))
  const r = data[i]
  const stage = VARIANTS[i][0]
  const counts = db.polarity
    .filter(d => d.stage === stage)
    .sort((a, b) => LABELS.indexOf(a.label) - LABELS.indexOf(b.label))
  const mixed = counts.find(d => d.label === 'CAMPURAN')!
  const control = data[STAGE_ORDER.indexOf(r.control)]
  const change = (j: number) => setFilter(String(j))

  const insight = i ? (
    <Tip lead={'Dibandingkan varian ' + control.desc[0] + ','}>
      {'perubahan F1 mikro sebesar ' +
        fmt(r.f1_micro - control.f1_micro) +
        ' dengan IK 95% dari ' +
        fmt(r.step_low) +
        ' hingga ' +
        fmt(r.step_high) +
        '.'}
    </Tip>
  ) : (
    'Varian A menggunakan kueri yang dipelajari tanpa penanda nama aspek. Varian ini menjadi titik awal pengujian.'
  )

  return {
    titleA: 'Dampak perubahan arsitektur',
    noteA: 'Pilih sepasang batang untuk menelusuri satu varian.',
    titleB: 'Polaritas · varian ' + stage,
    noteB: 'Jumlah temuan benar dan dua jenis kesalahan.',
    tiles: [
      ['F1 mikro ' + stage, fmt(r.f1_micro)],
      ['F1 makro ' + stage, fmt(r.f1_macro)],
      ['Campuran benar', mixed.tp + ' / ' + mixed.support],
      ['Positif palsu campuran', ints(mixed.fp)],
    ],
    insight,
    explain: EXPLAIN_BASE,
    legendA: legend('F1 mikro', metricLabel),
    legendB: legend('Benar', 'Positif palsu', 'Terlewat'),
    vizA: {
      kind: 'chart',
      label: 'F1 mikro dan ' + metricLabel.toLowerCase() + ' untuk varian A sampai E',
      build: () =>
        bars(
          VARIANTS.map(t => t[0]),
          [
            ['F1 mikro', data.map(d => d.f1_micro)],
            [metricLabel, data.map(d => d[k as keyof typeof d] as number)],
          ],
          { decimal: 4, percent: true },
        ),
      onPick: change,
    },
    vizB: {
      kind: 'chart',
      label: 'Benar, positif palsu, dan terlewat per polaritas untuk varian ' + stage,
      build: () =>
        bars(
          STATE_NAMES.slice(1),
          [
            ['Benar', counts.map(d => d.tp)],
            ['Positif palsu', counts.map(d => d.fp)],
            ['Terlewat', counts.map(d => d.fn)],
          ],
          { stack: true, decimal: 0, horizontal: true },
        ),
    },
    table: {
      title: 'Lima setelan AspectGate',
      rows: data.slice(),
      columns: [
        { key: 'desc', title: 'Varian' },
        { key: 'f1_micro', title: 'F1 mikro' },
        { key: 'f1_macro', title: 'F1 makro' },
        { key: 'f1_aspect', title: 'F1 aspek' },
        ...POLARITY.map(l => ({ key: 'recall_' + l, title: 'Sens. ' + stateName(l) })),
      ],
      highlight: r.desc,
      onPick: row => change(VARIANTS.indexOf(row.desc as string)),
      order: 'desc',
      direction: 1,
    },
  }
}

function exploratoryView({ c, extensions, setFilter }: ViewContext): ViewModel {
  const rows = extensions!
  const r = rows.find(d => d.stage === c.filter)!
  const k = c.metric as 'f1_macro' | 'rare_macro' | 'f1_aspect' | 'f1_micro'
  const stages = rows.map(d => d.stage)
  const select = (i: number) => setFilter(stages[i])

  return {
    titleA: 'Eksplorasi F–L · ' + EXTRA_FIELDS[k],
    noteA: 'C menjadi acuan dan E mewakili M11 utama. Pilih batang untuk meninjau satu varian.',
    titleB: 'Sentimen campuran',
    noteB: 'Jumlah temuan benar dan positif palsu pada enam aspek.',
    tiles: [
      [r.stage + ' · F1 makro', fmt(r.f1_macro)],
      ['F1 mikro', fmt(r.f1_micro)],
      ['Makro label langka', fmt(r.rare_macro)],
      ['Campuran benar', ints(r.mixed_tp)],
    ],
    insight: (
      <Tip lead={r.desc + '.'}>
        {r.stage === 'C'
          ? 'Acuan untuk selisih F1 makro.'
          : 'Selisih F1 makro terhadap C sebesar ' +
            fmt(r.d_macro_C) +
            ' dengan IK 95% dari ' +
            fmt(r.low_C) +
            ' hingga ' +
            fmt(r.high_C) +
            '.'}
      </Tip>
    ),
    explain: EXPLAIN_EXTRA,
    legendA: legend(EXTRA_FIELDS[k]),
    legendB: legend('Benar', 'Positif palsu'),
    vizA: {
      kind: 'chart',
      label: EXTRA_FIELDS[k] + ' untuk varian C sampai L',
      build: () => bars(stages, [[EXTRA_FIELDS[k], rows.map(d => d[k])]], { decimal: 4, percent: true }),
      onPick: select,
    },
    vizB: {
      kind: 'chart',
      label: 'Sentimen campuran benar dan positif palsu per varian',
      build: () =>
        bars(
          stages,
          [
            ['Benar', rows.map(d => d.mixed_tp)],
            ['Positif palsu', rows.map(d => d.mixed_fp)],
          ],
          { decimal: 0, horizontal: true },
        ),
      onPick: select,
    },
    table: {
      title: 'Eksplorasi F–L bersama acuan C dan E',
      rows: rows as unknown as Record<string, unknown>[],
      columns: [
        { key: 'desc', title: 'Varian' },
        ...Object.entries(EXTRA_FIELDS).map(([key, title]) => ({ key, title })),
        { key: 'mixed_tp', title: 'Campuran benar', precision: 0 },
        { key: 'mixed_fp', title: 'Positif palsu campuran', precision: 0 },
        { key: 'd_macro_C', title: 'Δ makro vs C' },
        { key: 'low_C', title: 'IK bawah' },
        { key: 'high_C', title: 'IK atas' },
      ],
      highlight: r.desc,
      onPick: row => select(stages.indexOf(row.stage as string)),
      order: 'desc',
      direction: 1,
    },
  }
}
