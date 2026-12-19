import { classifier } from '../../../site/svm.mjs'
import { isLoopback } from '../lib/data'
import type { Prediction, Results } from '../lib/types'

type Predictor = (text: string) => Prediction
let svm: Predictor | null = null

/** Load the exported M02 weights once. They arrive as base64 chunks in svm.json. */
async function loadSvm(): Promise<Predictor> {
  if (svm) return svm
  const response = await fetch('/assets/svm.json')
  if (!response.ok) {
    throw Error(
      'Bobot SVM belum dibuat. Gunakan scripts/export_svm.py dengan data berizin atau coba demo di sela-aspectgate.vercel.app.',
    )
  }
  const chunks = (await response.json()) as string[]
  const bytes = Uint8Array.from(atob(chunks.join('')), c => c.charCodeAt(0))
  if (bytes.length < 128) throw Error('Bobot SVM tidak lengkap. Muat ulang halaman.')
  svm = classifier(bytes.buffer) as Predictor
  return svm
}

/** Online M11 through the Vercel proxy. The server waits up to 85 s for the Space. */
async function predictOnline(text: string): Promise<Prediction> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 92000)
  try {
    const response = await fetch('/api/infer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, consent: true }),
      signal: controller.signal,
      redirect: 'error',
      cache: 'no-store',
    })
    const data = (await response.json().catch(() => null)) as (Prediction & { error?: string }) | null
    if (!response.ok || !data?.predictions) {
      throw Error(data?.error || 'Layanan daring belum siap. Coba lagi nanti atau pilih M02.')
    }
    return data
  } catch (error) {
    if (controller.signal.aborted) throw Error('Waktu tunggu habis. Coba lagi nanti atau pilih M02.', { cause: error })
    throw error
  } finally {
    clearTimeout(timer)
  }
}

/** Local checkpoints served by dashboard.py; only on a loopback host. */
async function predictLocal(text: string, setting: string, db: Results | null): Promise<Prediction> {
  if (!db?.local || !isLoopback()) throw Error('Gunakan SVM pada versi web.')
  const response = await fetch('/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, setting }),
  })
  const result = (await response.json()) as Prediction & { error?: string }
  if (!response.ok) throw Error(result.error)
  return result
}

export async function predict(setting: string, text: string, db: Results | null): Promise<Prediction> {
  if (setting === 'svm') return (await loadSvm())(text)
  if (setting === 'hf') return predictOnline(text)
  return predictLocal(text, setting, db)
}

/** Message shown while a prediction runs. */
export function busyMessage(setting: string) {
  if (setting === 'hf') return 'Menunggu prediksi Hugging Face. Pemuatan awal dapat memerlukan sekitar satu menit.'
  if (setting === 'svm') return 'Menganalisis teks di peramban…'
  return 'Memproses ulasan. Pemuatan awal model lokal dapat memerlukan beberapa detik.'
}

/** Network failures surface as TypeError; everything else carries its own message. */
export function errorMessage(error: unknown) {
  if (error instanceof TypeError) return 'Periksa koneksi ke aplikasi, lalu coba lagi.'
  return error instanceof Error ? error.message : String(error)
}
