import type { ExtensionRow } from '../lib/types'
import { EXTRA_FIELDS, EXTRA_NAMES } from './config'
import type { Extension } from './model'

const REQUIRED = [...Object.keys(EXTRA_FIELDS), 'mixed_tp', 'mixed_fp', 'd_macro_C', 'low_C', 'high_C'] as (keyof ExtensionRow)[]

/**
 * Load the exploratory F–L summary on demand. Rejects unless every expected
 * stage is present with finite numbers, so a partial file never reaches a chart.
 */
export async function loadExtensions(): Promise<Extension[]> {
  const response = await fetch('/extensions.json', { signal: AbortSignal.timeout(7000) })
  if (!response.ok) throw Error('extensions.json unavailable')
  const data: unknown = await response.json()
  if (!Array.isArray(data) || data.length !== Object.keys(EXTRA_NAMES).length) throw Error('unexpected shape')
  return Object.entries(EXTRA_NAMES).map(([stage, label]) => {
    const row = (data as ExtensionRow[]).find(r => r.stage === stage)
    if (!row || REQUIRED.some(k => !Number.isFinite(row[k]))) throw Error('incomplete stage ' + stage)
    return { ...row, desc: stage + ' · ' + label }
  })
}
