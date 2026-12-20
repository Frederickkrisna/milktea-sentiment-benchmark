import { type FormEvent, useEffect, useId, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { EXAMPLES, MAX_REVIEW_LENGTH } from '../lib/domain'
import type { Prediction, Results } from '../lib/types'
import { busyMessage, errorMessage, predict } from './predict'
import { PREDICTED } from './events'
import { ResultCard } from './ResultCard'

type Answer =
  | { kind: 'idle' }
  | { kind: 'message'; text: string; tone: 'info' | 'error' }
  | { kind: 'result'; result: Prediction }

interface Props {
  engines: Record<string, string>
  db: Results | null
}

/** Review input, predictor choice, consent for the online model, and the answer. */
export function ReviewForm({ engines, db }: Props) {
  const [text, setText] = useState(EXAMPLES[0])
  const [example, setExample] = useState(0)
  const [setting, setSetting] = useState('svm')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState<Answer>({ kind: 'idle' })
  const review = useRef<HTMLTextAreaElement>(null)
  const consentBox = useRef<HTMLInputElement>(null)
  const output = useRef<HTMLDivElement>(null)
  const ids = useId()
  const remote = setting === 'hf'

  // Consent never survives a back/forward navigation.
  useEffect(() => {
    const reset = () => setConsent(false)
    window.addEventListener('pageshow', reset)
    return () => window.removeEventListener('pageshow', reset)
  }, [])

  // Bring a long answer into view without jumping when it already fits.
  useEffect(() => {
    const node = output.current
    if (answer.kind === 'result' && node && node.getBoundingClientRect().bottom > innerHeight) {
      node.scrollIntoView({ block: 'nearest' })
    }
  }, [answer])

  function clearPrediction() {
    setConsent(false)
    setAnswer({ kind: 'idle' })
    window.dispatchEvent(new CustomEvent(PREDICTED, { detail: null }))
  }

  function nextExample() {
    const next = (example + 1) % EXAMPLES.length
    setExample(next)
    setText(EXAMPLES[next])
    clearPrediction()
    review.current?.focus()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const trimmed = text.trim()
    if (!trimmed) {
      review.current?.focus()
      return setAnswer({ kind: 'message', tone: 'error', text: 'Tulis ulasan terlebih dahulu.' })
    }
    if (remote && !consent) {
      consentBox.current?.focus()
      return setAnswer({
        kind: 'message',
        tone: 'error',
        text: 'Setujui pengiriman satu ulasan atau pilih M02 untuk analisis di peramban.',
      })
    }
    setBusy(true)
    setAnswer({ kind: 'message', tone: 'info', text: busyMessage(setting) })
    try {
      const result = await predict(setting, trimmed, db)
      setAnswer({ kind: 'result', result })
      // The cup beside the form stirs and shows the mentioned aspects.
      window.dispatchEvent(new CustomEvent(PREDICTED, { detail: result }))
    } catch (error) {
      setAnswer({ kind: 'message', tone: 'error', text: errorMessage(error) })
    } finally {
      // Consent covers exactly one submission.
      setConsent(false)
      setBusy(false)
    }
  }

  return (
    <div className="review">
      <form className="review__form" onSubmit={submit}>
        <div className="review__label-row">
          <label htmlFor={ids + 'review'} className="review__label">
            Ulasan pelanggan
          </label>
          <button type="button" className="btn btn-ghost btn-sm" onClick={nextExample} disabled={busy}>
            <Icon name="refresh" />
            Contoh lain
          </button>
        </div>
        <textarea
          id={ids + 'review'}
          ref={review}
          className="textarea"
          rows={3}
          maxLength={MAX_REVIEW_LENGTH}
          required
          readOnly={busy}
          placeholder="Ceritakan pengalamanmu di kedai teh susu…"
          value={text}
          onChange={event => {
            setText(event.target.value)
            clearPrediction()
          }}
        />
        <div className="review__actions">
          <label className="field review__engine">
            <span className="field-label">Model prediksi</span>
            <select
              className="select"
              autoComplete="off"
              value={setting}
              disabled={busy}
              onChange={event => {
                setSetting(event.target.value)
                clearPrediction()
              }}
            >
              {Object.entries(engines).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button className="btn btn-primary review__go" disabled={busy}>
            {busy ? 'Menganalisis…' : 'Analisis ulasan'}
            <Icon name="arrow" />
          </button>
        </div>

        {remote ? (
          <p className="review__note review__consent">
            <input
              type="checkbox"
              id={ids + 'consent'}
              ref={consentBox}
              autoComplete="off"
              required
              disabled={busy}
              checked={consent}
              onChange={event => setConsent(event.target.checked)}
            />
            <label htmlFor={ids + 'consent'}>
              Saya setuju mengirim ulasan ini melalui Vercel ke Hugging Face untuk satu prediksi. Hindari data pribadi.
            </label>
          </p>
        ) : (
          <p className="review__note">
            <Icon name="lock" />
            Ulasan diproses di perangkat ini dan tidak disimpan.
          </p>
        )}
      </form>

      <div ref={output} role="status" aria-live="polite" className="review__output">
        {answer.kind === 'message' && (
          <p className={'review__message' + (answer.tone === 'error' ? ' is-error' : '')}>
            {answer.tone === 'error' ? <Icon name="alert" /> : <span className="spinner" aria-hidden="true" />}
            {answer.text}
          </p>
        )}
        {answer.kind === 'result' && <ResultCard result={answer.result} />}
        {answer.kind === 'idle' && (
          <p className="review__hint">Hasil enam aspek akan muncul di sini setelah analisis.</p>
        )}
      </div>
    </div>
  )
}
