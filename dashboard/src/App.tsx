import { useCallback, useRef, useState } from 'react'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { InfoDialog, type InfoDialogHandle } from './components/InfoDialog'
import { useResults } from './lib/useResults'
import type { View } from './lib/views'
import { BenchmarkSection } from './sections/BenchmarkSection'
import { TesterSection } from './sections/TesterSection'
import type { ViewRequest } from './workspace/Workspace'

export function App() {
  const results = useResults()
  const [request, setRequest] = useState<ViewRequest>({ view: 'performance', seq: 0 })
  const guide = useRef<InfoDialogHandle>(null)

  const openView = useCallback((view: View) => setRequest(r => ({ view, seq: r.seq + 1 })), [])

  return (
    <>
      <a className="skip-link" href="#konten">
        Lewati ke konten
      </a>
      <Header view={request.view} onOpenView={openView} onOpenGuide={trigger => guide.current?.open(trigger)} />
      <main id="konten" tabIndex={-1}>
        <TesterSection results={results} />
        <BenchmarkSection state={results} request={request} onRequest={openView} />
      </main>
      <Footer source={results.status === 'ready' ? results.db.source : undefined} />
      <InfoDialog ref={guide} />
    </>
  )
}
