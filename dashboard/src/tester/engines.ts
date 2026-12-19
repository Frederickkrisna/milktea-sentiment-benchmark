import { isLoopback } from '../lib/data'
import type { Results } from '../lib/types'

/** Predictors the form can offer. svm runs in the browser; the rest need a server. */
const CODING: Record<string, string> = {
  augmented: 'M11 · AspectGate J',
  calibrated: 'M11 · AspectGate C',
  adjusted: 'M11 · AspectGate E',
  winner: 'M10 · IndoBERT',
  semantic: 'M11 · AspectGate B',
  weighted: 'M11 · AspectGate D',
  svm: 'M02 · SVM',
}

export const DEFAULT_ENGINES: Record<string, string> = { svm: CODING.svm }

/**
 * On dashboard.py at localhost, offer every refit checkpoint it reports.
 * The winner's label is the full model name of the best micro-F1 system.
 */
export function localEngines(db: Results): Record<string, string> | null {
  if (db.source !== 'local' || !db.local || !isLoopback()) return null
  const coding = { ...CODING, winner: db.summary[db.winner! - 1].model }
  return Object.fromEntries(Object.entries(coding).filter(([k]) => k === 'svm' || db.settings!.includes(k as never)))
}

/**
 * On the HTTPS site, ask /api/infer whether the online M11 is configured.
 * Configuration discovery only: no review leaves the page here.
 */
export async function onlineEngine(db: Results): Promise<[string, string] | null> {
  if (db.source === 'local' || location.protocol !== 'https:') return null
  try {
    const response = await fetch('/api/infer', { cache: 'no-store', redirect: 'error' })
    if (!response.ok || !response.headers.get('content-type')?.includes('json')) return null
    const info = (await response.json()) as { configured?: boolean; model?: string }
    const variant = /^M11 IndoBERT P2 \+ AspectGate \(([CHJ])\)$/.exec(info?.model ?? '')?.[1]
    return info?.configured === true && variant ? ['hf', 'M11 · ' + variant + ' daring'] : null
  } catch {
    return null
  }
}
