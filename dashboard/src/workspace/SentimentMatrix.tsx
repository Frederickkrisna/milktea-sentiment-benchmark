import { SEQ_HIGH, SEQ_LOW } from '../charts/theme'
import { ASPECTS, aspectName, aspectShort, type Aspect, POLARITY, type Polarity, STATE_NAMES, stateName } from '../lib/domain'
import { fmt } from '../lib/format'
import type { ClassRow } from '../lib/types'
import { MEASURES } from './config'

interface Props {
  /** Class rows of one model, without TIDAK_DISEBUT. */
  rows: ClassRow[]
  measure: string
  aspect: Aspect
  active: Polarity
  onPick: (aspect: Aspect, label: Polarity) => void
}

/** White or ink text, whichever contrasts more with the cell (WCAG luminance). */
function readableOn(rgb: number[]) {
  const [r, g, b] = rgb.map(v => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  // Crossover where white and #18181b give the same contrast ratio.
  return luminance < 0.2 ? '#ffffff' : '#18181b'
}

/** 6 aspects × 4 polarities. Darker cells mean a higher value of the chosen measure. */
export function SentimentMatrix({ rows, measure, aspect, active, onPick }: Props) {
  const k = measure as 'f1' | 'support' | 'predicted' | 'tp'
  const max = k === 'f1' ? 1 : Math.max(...rows.map(d => d[k]))

  return (
    <div className="matrix" role="group" aria-label="Peta 24 pasangan aspek dan sentimen">
      <span />
      {STATE_NAMES.slice(1).map(s => (
        <span key={s} className="matrix__col">
          {s}
        </span>
      ))}
      {ASPECTS.map(a => (
        <MatrixRow key={a} a={a} rows={rows} k={k} max={max} aspect={aspect} active={active} onPick={onPick} />
      ))}
    </div>
  )
}

function MatrixRow({
  a,
  rows,
  k,
  max,
  aspect,
  active,
  onPick,
}: { a: Aspect; k: 'f1' | 'support' | 'predicted' | 'tp'; max: number } & Omit<Props, 'measure'>) {
  return (
    <>
      <span className="matrix__row">{aspectShort(a)}</span>
      {POLARITY.map(l => {
        const v = rows.find(d => d.aspect === a && d.label === l)![k]
        // Counts use a square-root scale so small cells stay distinguishable.
        const power = k === 'f1' ? v : Math.sqrt(v / (max || 1))
        const rgb = SEQ_LOW.map((n, i) => Math.round(n + (SEQ_HIGH[i] - n) * power))
        const label = fmt(v, k === 'f1' ? 2 : 0)
        const text = aspectName(a) + ', ' + stateName(l) + ', ' + MEASURES[k] + ' ' + label
        const pressed = aspect === a && l === active
        return (
          <button
            key={l}
            type="button"
            className="matrix__cell"
            aria-label={text}
            title={text}
            aria-pressed={pressed}
            style={{ background: `rgb(${rgb})`, color: readableOn(rgb) }}
            onClick={() => onPick(a, l)}
          >
            {label}
          </button>
        )
      })}
    </>
  )
}
