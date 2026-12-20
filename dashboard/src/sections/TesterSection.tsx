import { useEffect, useState } from 'react'
import type { ResultsState } from '../lib/useResults'
import { Cup } from '../tester/Cup'
import { DEFAULT_ENGINES, localEngines, onlineEngine } from '../tester/engines'
import { ReviewForm } from '../tester/ReviewForm'
import './TesterSection.css'

/** "Uji ulasan": type or pick a review and read the six predicted aspects beside the cup. */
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
    <section id="uji" className="hero" aria-labelledby="tester-title">
      <div className="page hero__grid">
        <div className="hero__copy">
          <h1 id="tester-title" className="display hero__title">
            Baca rasa di balik <span className="hero__key">ulasan.</span>
          </h1>
          <p className="hero__lede">Dari rasa teh sampai pelayanan, kenali sentimen pelanggan dalam satu ulasan.</p>
          <div className="hero__card">
            <ReviewForm engines={engines} db={db} />
          </div>
        </div>
        <div className="hero__stage">
          <Cup />
        </div>
      </div>
      <Drip />
    </section>
  )
}

/** Brown-sugar syrup running off the hero into the page. Decorative. */
function Drip() {
  return (
    <svg className="hero__drip" viewBox="0 0 1440 72" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0h1440v18c-40 0-52 10-58 26-5 13-17 15-22 2-6-17-20-28-62-28H1080c-30 0-40 8-44 20-3 10-14 11-17 1-5-14-14-21-44-21H690c-34 0-44 12-48 32-3 16-18 17-21 1-4-21-12-33-48-33H330c-26 0-36 7-39 18-3 9-13 9-15 0-3-11-12-18-38-18H0z" />
    </svg>
  )
}
