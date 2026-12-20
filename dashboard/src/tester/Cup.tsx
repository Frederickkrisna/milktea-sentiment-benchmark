import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { ASPECTS, aspectShort, LABELS, stateName, type Label } from '../lib/domain'
import type { Prediction } from '../lib/types'
import { PREDICTED } from './events'

type Tag = { aspect: string; label: Label }

/**
 * The milk tea cup beside the tester. scene.js builds it in Three.js, takes over
 * the host once the first frame renders and adds the `ready` class; until then,
 * or without WebGL, a flat drawing shows. After each analysis the mentioned
 * aspects float beside the glass.
 */
export function Cup() {
  const host = useRef<HTMLDivElement>(null)
  const [tags, setTags] = useState<{ key: number; list: Tag[] }>({ key: 0, list: [] })

  useEffect(() => {
    let cancelled = false
    let dispose: (() => void) | undefined
    import('./scene.js')
      .then(scene => scene.mount(host.current!))
      .then(stop => {
        if (cancelled) stop()
        else dispose = stop
      })
      .catch(() => {})
    return () => {
      cancelled = true
      dispose?.()
    }
  }, [])

  useEffect(() => {
    const onPredicted = (event: Event) => {
      const result = (event as CustomEvent<Prediction | null>).detail
      const list = result
        ? ASPECTS.filter(a => result.predictions[a] !== LABELS[0])
            .slice(0, 4)
            .map(a => ({ aspect: aspectShort(a), label: result.predictions[a] }))
        : []
      setTags(t => (t.list.length === 0 && list.length === 0 ? t : { key: t.key + 1, list }))
    }
    window.addEventListener(PREDICTED, onPredicted)
    return () => window.removeEventListener(PREDICTED, onPredicted)
  }, [])

  return (
    <div className="cup" ref={host}>
      <div className="cup__backdrop" aria-hidden="true" />
      <svg className="cup__orbit" viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true">
        <path d="M70 300C20 230 30 120 110 70" />
        <path d="M300 64c70 50 92 160 34 236" />
      </svg>
      <CupDrawing />
      <ul className="cup__tags" key={tags.key} aria-hidden="true">
        {tags.list.map((tag, i) => (
          <li key={tag.aspect} className={'cup__tag state-' + tag.label} style={{ '--i': i } as CSSProperties}>
            <i />
            {tag.aspect} · {stateName(tag.label)}
          </li>
        ))}
      </ul>
      <div className="cup__controls">
        <button type="button" className="btn btn-secondary btn-sm stir" title="Aduk boba di dasar gelas">
          <Icon name="stir" />
          Aduk boba
        </button>
        <button type="button" className="btn btn-secondary btn-sm rotate" title="Putar gelas atau gunakan tombol panah kanan dan kiri">
          <Icon name="rotate" />
          Putar 360°
        </button>
      </div>
    </div>
  )
}

/** Flat fallback used until, or instead of, the 3D cup. */
function CupDrawing() {
  return (
    <svg className="cup__drawing" viewBox="0 0 200 240" role="img" aria-label="Ilustrasi gelas teh susu dengan mutiara tapioka">
      <path d="M112 30 130 2" stroke="#2b1a12" strokeWidth="9" strokeLinecap="round" />
      <path d="M48 40h104l-12 168a12 12 0 0 1-12 11H72a12 12 0 0 1-12-11z" fill="#f3e4cf" />
      <path d="M51 70h98l-9 138a12 12 0 0 1-12 11H72a12 12 0 0 1-12-11z" fill="#d7b083" />
      <path d="M55 140h90l-5 68a12 12 0 0 1-12 11H72a12 12 0 0 1-12-11z" fill="#7d3f19" />
      <path d="M53 104h94l-2 34H56z" fill="#f6ead8" />
      <rect x="40" y="32" width="120" height="12" rx="6" fill="#fffaf2" stroke="#2b1a12" strokeOpacity=".15" />
      {[
        [78, 200], [100, 204], [122, 200], [68, 182], [89, 186], [111, 186], [132, 182], [100, 168], [78, 166], [122, 166],
      ].map(([cx, cy]) => (
        <circle key={cx + '-' + cy} cx={cx} cy={cy} r="8.5" fill="#26120a" />
      ))}
    </svg>
  )
}
