import { useRef, useState } from 'react'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { InfoDialog, type InfoDialogHandle } from './components/InfoDialog'
import { useResults } from './lib/useResults'
import type { View } from './lib/views'
import { BenchmarkSection } from './sections/BenchmarkSection'
import { TesterSection } from './sections/TesterSection'

export function App() {
  const results = useResults()
  const [view, setView] = useState<View>('performance')
  const guide = useRef<InfoDialogHandle>(null)

  return (
    <>
      <Header onOpenView={setView} onOpenGuide={trigger => guide.current?.open(trigger)} />
      <main>
        <TesterSection />
        <BenchmarkSection state={results} view={view} />
      </main>
      <Footer source={results.status === 'ready' ? results.db.source : undefined} />
      <InfoDialog ref={guide} />
    </>
  )
}
