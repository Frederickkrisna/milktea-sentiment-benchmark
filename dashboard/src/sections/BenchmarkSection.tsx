import { Icon } from '../components/Icon'
import { ints } from '../lib/format'
import type { ResultsState } from '../lib/useResults'
import type { View } from '../lib/views'
import './BenchmarkSection.css'

interface Props {
  state: ResultsState
  view: View
}

/** "Bandingkan 11 model": the analytic workspace over the aggregate snapshot. */
export function BenchmarkSection({ state }: Props) {
  const cohort =
    state.status === 'ready'
      ? `${ints(state.db.summary[0].n)} ulasan · 5 lipatan uji · ${ints(state.db.summary[0].cells)} keputusan aspek berlabel mayoritas`
      : state.status === 'error'
        ? 'Grafik belum dapat dimuat. ' + state.message
        : 'Memuat hasil validasi silang…'

  return (
    <section id="analisis" className="benchmark page" aria-labelledby="benchmark-title">
      <div className="benchmark__head">
        <div>
          <h2 id="benchmark-title">Bandingkan 11 model</h2>
          <p className={'benchmark__cohort' + (state.status === 'error' ? ' is-error' : '')} role="status">
            {state.status === 'error' && <Icon name="alert" />}
            {cohort}
          </p>
        </div>
      </div>

      {state.status === 'loading' && <div className="benchmark__skeleton" aria-hidden="true" />}
    </section>
  )
}
