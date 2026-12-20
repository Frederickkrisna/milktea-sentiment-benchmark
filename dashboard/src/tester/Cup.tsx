import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'

/**
 * The milk tea cup. scene.js (the original Three.js viewer) takes over the host
 * once the first WebGL frame renders and adds the `ready` class; until then, or
 * when WebGL or the model file is unavailable, the poster or a drawing shows.
 * The scene and Three.js load lazily, after the page is interactive.
 */
export function Cup() {
  const host = useRef<HTMLDivElement>(null)
  const [posterMissing, setPosterMissing] = useState(false)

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

  return (
    <div className="cup" ref={host}>
      {posterMissing ? (
        <CupDrawing />
      ) : (
        <img
          className="cup__poster"
          src="/assets/milktea.png"
          alt="Gelas teh susu dengan es dan mutiara tapioka"
          fetchPriority="high"
          onError={() => setPosterMissing(true)}
        />
      )}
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

/** Flat fallback used when neither the 3D model nor its poster is available. */
function CupDrawing() {
  return (
    <svg className="cup__drawing" viewBox="0 0 200 240" role="img" aria-label="Ilustrasi gelas teh susu dengan mutiara tapioka">
      <path d="M112 30 128 4" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round" />
      <path d="M48 40h104l-12 168a12 12 0 0 1-12 11H72a12 12 0 0 1-12-11z" fill="#efe4d3" />
      <path d="M52 92h96l-8 116a12 12 0 0 1-12 11H72a12 12 0 0 1-12-11z" fill="#e3cfb2" />
      <rect x="40" y="30" width="120" height="14" rx="7" fill="var(--ink)" />
      {[
        [80, 196], [100, 200], [120, 196], [70, 178], [90, 182], [110, 180], [130, 176], [100, 164],
      ].map(([cx, cy]) => (
        <circle key={cx + '-' + cy} cx={cx} cy={cy} r="8" fill="#3b2a24" />
      ))}
    </svg>
  )
}
