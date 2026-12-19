import { bars, rank } from '../../charts/builders'
import { ASPECT_SHORT, ASPECTS, aspectName, type Aspect, modelId } from '../../lib/domain'
import { fmt, ints } from '../../lib/format'
import type { AspectRow } from '../../lib/types'
import { legend } from '../legend'
import type { ViewContext, ViewModel } from '../model'
import { Tip } from '../Tip'

const EXPLAIN =
  'Aspek yang tidak dikenali dihitung sebagai terlewat. Aspek berlebih muncul dalam prediksi tetapi tidak ada pada acuan. Salah polaritas berarti penyebutan aspek dikenali, tetapi sentimennya keliru. Ketiga kategori ini terpisah. Jumlah kesalahan bergantung pada banyaknya ulasan per aspek.'

type Ranked = AspectRow & { total: number } & Record<string, unknown>

/** Pola kesalahan: models ranked on one aspect, and the error mix of the selected model. */
export function errorsView({ db, c, choose, setFilter }: ViewContext): ViewModel {
  const a = c.filter as Aspect
  const k = c.metric as 'f1_pair' | 'f1_aspect'
  const m = c.model.slice(0, 3)
  const rows = db.aspects
    .filter(d => d.aspect === a)
    .map(d => ({ ...d, total: d.missed + d.spurious + d.wrong_polarity }) as Ranked)
    .sort((x, y) => y[k] - x[k])
  const r = rows.find(d => d.model === c.model)!
  const best = rows[0]
  const mine = ASPECTS.map(x => db.aspects.find(d => d.aspect === x && d.model === c.model)!)
  const head = k === 'f1_pair' ? 'F1 pasangan' : 'F1 aspek'

  return {
    titleA: head + ' · ' + aspectName(a),
    noteA: 'Pilih model pada grafik untuk melihat pola kesalahannya di enam aspek.',
    titleB: 'Jenis kesalahan · ' + m,
    noteB: 'Pilih batang untuk memperbarui aspek di grafik peringkat.',
    tiles: [
      [m + ' · ' + head, fmt(r[k])],
      ['Aspek terlewat', ints(r.missed)],
      ['Aspek berlebih', ints(r.spurious)],
      ['Salah polaritas', ints(r.wrong_polarity)],
    ],
    insight: (
      <Tip lead={modelId(best.model) + ' memimpin untuk ' + aspectName(a).toLowerCase() + '.'}>
        {m +
          ' mengenali ' +
          ints(r.support - r.missed) +
          ' dari ' +
          ints(r.support) +
          ' penyebutan. Dari jumlah yang dikenali, ' +
          ints(r.support - r.missed - r.wrong_polarity) +
          ' juga mendapat polaritas yang tepat.'}
      </Tip>
    ),
    explain: EXPLAIN,
    legendB: legend('Terlewat', 'Berlebih', 'Salah polaritas'),
    vizA: {
      kind: 'chart',
      label: head + ' per model untuk ' + aspectName(a),
      build: width => rank(rows, { field: k, choice: c.model }, width),
      onPick: i => choose(rows[i]),
    },
    vizB: {
      kind: 'chart',
      label: 'Jenis kesalahan ' + m + ' pada enam aspek',
      build: () =>
        bars(
          ASPECT_SHORT,
          [
            ['Terlewat', mine.map(d => d.missed)],
            ['Berlebih', mine.map(d => d.spurious)],
            ['Salah polaritas', mine.map(d => d.wrong_polarity)],
          ],
          { horizontal: true, stack: true, decimal: 0 },
        ),
      onPick: i => setFilter(ASPECTS[i]),
    },
    table: {
      title: 'Kesalahan per model · ' + aspectName(a),
      rows,
      columns: [
        { key: 'model', title: 'Model' },
        { key: 'support', title: 'Acuan', precision: 0 },
        { key: 'f1_aspect', title: 'F1 aspek' },
        { key: 'f1_pair', title: 'F1 pasangan' },
        { key: 'missed', title: 'Terlewat', precision: 0 },
        { key: 'spurious', title: 'Berlebih', precision: 0 },
        { key: 'wrong_polarity', title: 'Salah polaritas', precision: 0 },
        { key: 'total', title: 'Total kesalahan', precision: 0 },
      ],
      highlight: c.model,
      onPick: row => choose(row as { model: string }),
      order: k,
    },
  }
}
