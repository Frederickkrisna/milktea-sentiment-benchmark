import { lazy, Suspense } from 'react'
import { Icon } from '../components/Icon'
import { ints } from '../lib/format'
import type { ResultsState } from '../lib/useResults'
import type { View } from '../lib/views'
import type { ViewRequest } from '../workspace/Workspace'
import './BenchmarkSection.css'

// ECharts is the heaviest dependency; load it only once results are ready.
const Workspace = lazy(() => import('../workspace/Workspace').then(m => ({ default: m.Workspace })))

interface Props {
  state: ResultsState
  request: ViewRequest
  onRequest: (view: View) => void
}

/** "Bandingkan 11 model": the analytic workspace over the aggregate snapshot. */
export function BenchmarkSection({ state, request, onRequest }: Props) {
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
          <h2 id="benchmark-title" className="display">Bandingkan 11 model</h2>
          <p className={'benchmark__cohort' + (state.status === 'error' ? ' is-error' : '')} role="status">
            {state.status === 'error' && <Icon name="alert" />}
            {cohort}
          </p>
        </div>
      </div>

      {state.status === 'loading' && <Skeleton />}
      {state.status === 'ready' && (
        <Suspense fallback={<Skeleton />}>
          <Workspace db={state.db} request={request} onRequest={onRequest} />
        </Suspense>
      )}
    </section>
  )
}

const Skeleton = () => <div className="benchmark__skeleton" aria-hidden="true" />
