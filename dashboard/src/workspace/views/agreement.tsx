import { bars } from '../../charts/builders'
import { ASPECT_SHORT, ASPECTS, aspectName, type Aspect } from '../../lib/domain'
import { fmt, ints, pct } from '../../lib/format'
import { legend } from '../legend'
import type { ViewContext, ViewModel } from '../model'
import { Tip } from '../Tip'

const EXPLAIN =
  'Kesepakatan dihitung sebelum pemilihan mayoritas dan deduplikasi. Alfa memperhitungkan kesepakatan yang dapat terjadi secara kebetulan. Nilai penyebutan menggabungkan semua polaritas, sedangkan keadaan membedakan lima kemungkinan. Interval berasal dari 2.000 pengambilan sampel ulang. Fase percontohan tidak digunakan untuk melatih model.'

/** Anotasi: Krippendorff's alpha and full agreement of the three annotators. */
export function agreementView({ db, c, metricLabel, setFilter }: ViewContext): ViewModel {
  const phase = c.metric
  const a = c.filter as Aspect
  const source = db.agreement.filter(d => d.phase === phase)
  const rows = ASPECTS.map((aspect, j) => {
    const find = (task: string) => source.find(d => d.task === task && d.aspect === aspect)!
    const r = find('state')
    const p = find('presence')
    return {
      ...r,
      name: ASPECT_SHORT[j],
      presence: p.alpha,
      unanimousPresence: p.unanimous,
      others: r.n_three - r.unanimous,
    }
  })
  const r = rows.find(d => d.aspect === a)!
  const cohort = source.find(d => d.task === 'nominal')!
  const select = (row: { aspect: string }) => setFilter(row.aspect)

  return {
    titleA: 'Kesepakatan tiga penilai',
    noteA: 'Alfa Krippendorff untuk penyebutan aspek dan keadaan sentimen.',
    titleB: aspectName(a),
    noteB: 'Kesepakatan penuh pada ulasan dengan tiga penilaian yang sah.',
    tiles: [
      ['Ulasan fase', ints(cohort.n)],
      ['Alfa cakupan', fmt(cohort.alpha)],
      ['Alfa keadaan', fmt(r.alpha)],
      ['Bulat dari tiga', pct(r.unanimous / r.n_three)],
    ],
    insight: (
      <Tip lead={'Alfa keadaan ' + r.name.toLowerCase()}>
        {'memiliki IK 95% dari ' +
          fmt(r.low) +
          ' hingga ' +
          fmt(r.high) +
          '. ' +
          ints(r.n_three) +
          ' dari ' +
          ints(r.n) +
          ' ulasan memiliki tiga penilaian aspek yang sah.'}
      </Tip>
    ),
    explain: EXPLAIN,
    legendA: legend('Disebut', 'Keadaan'),
    legendB: legend('Sepakat penuh', 'Lainnya'),
    vizA: {
      kind: 'chart',
      label: 'Alfa penyebutan dan keadaan untuk enam aspek',
      build: () =>
        bars(
          ASPECT_SHORT,
          [
            ['Disebut', rows.map(d => d.presence)],
            ['Keadaan', rows.map(d => d.alpha)],
          ],
          { horizontal: true },
        ),
      onPick: i => select(rows[i]),
    },
    vizB: {
      kind: 'chart',
      label: 'Kesepakatan penuh untuk ' + aspectName(a),
      build: () =>
        bars(
          ['Disebut', 'Keadaan'],
          [
            ['Sepakat penuh', [r.unanimousPresence, r.unanimous]],
            ['Lainnya', [r.n_three - r.unanimousPresence, r.others]],
          ],
          { stack: true, decimal: 0, horizontal: true },
        ),
    },
    table: {
      title: 'Kesepakatan · ' + metricLabel,
      rows: rows.slice(),
      columns: [
        { key: 'name', title: 'Aspek' },
        { key: 'n', title: 'Dapat dinilai', precision: 0 },
        { key: 'n_three', title: 'Tiga penilai', precision: 0 },
        { key: 'unanimous', title: 'Sepakat penuh', precision: 0 },
        { key: 'presence', title: 'Alfa disebut' },
        { key: 'alpha', title: 'Alfa keadaan' },
        { key: 'low', title: 'IK keadaan bawah' },
        { key: 'high', title: 'IK keadaan atas' },
      ],
      highlight: r.name,
      onPick: row => select(row as { aspect: string }),
      order: 'alpha',
    },
  }
}
