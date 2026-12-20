import type { CSSProperties } from 'react'
import { ASPECTS, aspectName, LABELS, stateName } from '../lib/domain'
import type { Prediction } from '../lib/types'

/** Six aspects in fixed order with their predicted state; unmentioned aspects are visually quieter. */
export function ResultCard({ result }: { result: Prediction }) {
  const count = Object.values(result.predictions).filter(v => v !== LABELS[0]).length
  return (
    <div className="result">
      <h2 className="result__head">
        <span className="result__count">{count}</span> aspek terdeteksi
        <span className="result__model">{result.model}</span>
      </h2>
      <dl className="result__grid">
        {ASPECTS.map((a, i) => {
          const v = result.predictions[a]
          return (
            <div key={a} className={'result__item state-' + v} style={{ '--i': i } as CSSProperties}>
              <dt>{aspectName(a)}</dt>
              <dd>
                <i aria-hidden="true" />
                {stateName(v)}
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
