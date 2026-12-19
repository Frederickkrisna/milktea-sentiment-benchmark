import { useEffect, useState } from 'react'
import type { ResultsState } from '../lib/useResults'
import { Cup } from '../tester/Cup'
import { DEFAULT_ENGINES, localEngines, onlineEngine } from '../tester/engines'
import { ReviewForm } from '../tester/ReviewForm'
import './TesterSection.css'

/** "Uji ulasan": type or pick a review and read the six predicted aspects. */
export function TesterSection({ results }: { results: ResultsState }) {
  const db = results.status === 'ready' ? results.db : null
  const [online, setOnline] = useState<[string, string] | null>(null)

  useEffect(() => {
    if (!db) return
    let alive = true
    onlineEngine(db).then(found => alive && setOnline(found))
    return () => {
      alive = false
    }
  }, [db])

  const engines = (db && localEngines(db)) ?? { ...DEFAULT_ENGINES, ...(online ? { [online[0]]: online[1] } : {}) }

  return (
    <section id="uji" className="tester page" aria-labelledby="tester-title">
      <div className="tester__intro">
        <p className="eyebrow">Uji ulasan</p>
        <h1 id="tester-title">Baca rasa di balik ulasan.</h1>
        <p className="tester__lede">Dari rasa teh sampai pelayanan, kenali sentimen pelanggan dalam satu ulasan.</p>
      </div>
      <div className="tester__grid">
        <div className="tester__form panel">
          <ReviewForm engines={engines} db={db} />
        </div>
        <div className="tester__visual panel">
          <Cup />
        </div>
      </div>
    </section>
  )
}
