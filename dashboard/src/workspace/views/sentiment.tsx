import { bars } from '../../charts/builders'
import { aspectName, type Aspect, LABELS, POLARITY, STATE_NAMES, stateName } from '../../lib/domain'
import { fmt, ints } from '../../lib/format'
import { MEASURES } from '../config'
import { legend } from '../legend'
import type { ViewContext, ViewModel } from '../model'
import { SentimentMatrix } from '../SentimentMatrix'
import { Tip } from '../Tip'

const EXPLAIN =
  'F1 pasangan bernilai nol bila tidak ada temuan yang benar. Kelas tidak disebut dikeluarkan dari matriks. Perubahan aspek memperbarui rincian dan tabel. Jumlah positif palsu dihitung dari prediksi dikurangi temuan benar. Satu salah polaritas menimbulkan satu positif palsu dan satu pasangan terlewat.'

/** Peta sentimen: the 24 aspect × polarity cells of one model. */
export function sentimentView({ db, c, pickCell }: ViewContext): ViewModel {
  const rows = db.classes.filter(d => d.model === c.model && d.label !== LABELS[0])
  const aspect = c.filter as Aspect
  const k = c.metric
  const data = rows
    .filter(d => d.aspect === aspect)
    .sort((a, b) => LABELS.indexOf(a.label) - LABELS.indexOf(b.label))
  const sel = data.find(d => d.label === c.activeLabel)!
  const a = db.aspects.find(d => d.model === c.model && d.aspect === aspect)!
  const picked = c.model.slice(0, 3)

  return {
    titleA: 'Peta 24 pasangan · ' + picked,
    noteA: 'Pilih sel untuk melihat hitungan acuan dan prediksi per aspek.',
    titleB: aspectName(aspect),
    noteB: 'Jumlah pasangan menurut polaritas. Pilih batang untuk menelusuri kesalahan.',
    tiles: [
      ['Acuan aspek', ints(a.support)],
      ['F1 aspek', fmt(a.f1_aspect)],
      ['F1 pasangan', fmt(a.f1_pair)],
      ['Salah polaritas', ints(a.wrong_polarity)],
    ],
    insight: (
      <Tip lead={aspectName(aspect) + ' · ' + stateName(c.activeLabel) + '.'}>
        {ints(sel.tp) +
          ' benar dari ' +
          ints(sel.support) +
          ' pasangan acuan. ' +
          ints(sel.predicted - sel.tp) +
          ' positif palsu dan ' +
          ints(sel.support - sel.tp) +
          ' terlewat.'}
      </Tip>
    ),
    explain: EXPLAIN,
    legendA: 'Warna lebih pekat menunjukkan ' + MEASURES[k].toLowerCase() + ' lebih tinggi.',
    legendB: legend('Acuan', 'Prediksi', 'Benar'),
    vizA: {
      kind: 'node',
      node: <SentimentMatrix rows={rows} measure={k} aspect={aspect} active={c.activeLabel} onPick={pickCell} />,
    },
    vizB: {
      kind: 'chart',
      label: 'Acuan, prediksi, dan benar per polaritas untuk ' + aspectName(aspect),
      build: () =>
        bars(
          STATE_NAMES.slice(1),
          [
            ['Acuan', data.map(d => d.support)],
            ['Prediksi', data.map(d => d.predicted)],
            ['Benar', data.map(d => d.tp)],
          ],
          { decimal: 0 },
        ),
      onPick: i => pickCell(aspect, POLARITY[i]),
    },
    table: {
      title: 'Polaritas · ' + aspectName(aspect) + ' · ' + picked,
      rows: data.map(d => ({
        ...d,
        state: stateName(d.label),
        model: picked,
        aspect: aspectName(aspect),
        fp: d.predicted - d.tp,
        fn: d.support - d.tp,
      })),
      columns: [
        { key: 'state', title: 'Sentimen' },
        { key: 'model', title: 'Model' },
        { key: 'aspect', title: 'Aspek' },
        { key: 'support', title: 'Acuan', precision: 0 },
        { key: 'predicted', title: 'Prediksi', precision: 0 },
        { key: 'tp', title: 'Benar', precision: 0 },
        { key: 'fp', title: 'Positif palsu', precision: 0 },
        { key: 'fn', title: 'Terlewat', precision: 0 },
        { key: 'f1', title: 'F1' },
      ],
      highlight: stateName(c.activeLabel),
      onPick: row => pickCell(aspect, (row as { label: (typeof POLARITY)[number] }).label),
      order: 'support',
    },
  }
}
