import type { DataSource, Results } from './types'

/** Local-only features (checkpoint predictors) are offered on loopback hosts only. */
export const isLoopback = () => ['localhost', '127.0.0.1'].includes(location.hostname)

/**
 * Load the aggregate snapshot. Order matches the original page:
 * 1. /api/results (Vercel function or dashboard.py reading results/*.csv)
 * 2. /aggregate.json when the API is missing or does not answer with JSON.
 * A 503 from dashboard.py means its CSV folder is incomplete, which is an error
 * rather than a reason to fall back silently.
 */
export async function loadResults(): Promise<Results> {
  let response = await fetch('/api/results').catch(() => null)
  if (response?.status === 503) throw Error('Tabel lokal tidak lengkap. Periksa folder results.')
  if (!response?.ok || !response.headers.get('content-type')?.includes('json')) {
    response = await fetch('/aggregate.json')
  }
  const db = (await response.json()) as Results
  db.summary.sort((a, b) => a.model.localeCompare(b.model))
  return db
}

const SOURCE_NAMES: Record<DataSource, string> = {
  local: 'Hasil lokal',
  bundled: 'Salinan agregat',
  supabase: 'Supabase',
}

export const sourceName = (source: string) => SOURCE_NAMES[source as DataSource] ?? SOURCE_NAMES.bundled
