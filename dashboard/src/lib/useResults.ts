import { useEffect, useState } from 'react'
import { loadResults } from './data'
import type { Results } from './types'

export type ResultsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; db: Results }

/** Fetch the aggregate snapshot once per page load. */
export function useResults(): ResultsState {
  const [state, setState] = useState<ResultsState>({ status: 'loading' })

  useEffect(() => {
    let alive = true
    loadResults()
      // Fonts must be ready before charts measure their labels.
      .then(async db => {
        await document.fonts.ready
        if (alive) setState({ status: 'ready', db })
      })
      .catch((error: unknown) => {
        if (alive) setState({ status: 'error', message: error instanceof Error ? error.message : String(error) })
      })
    return () => {
      alive = false
    }
  }, [])

  return state
}
