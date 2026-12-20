import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { View } from '../lib/views'
import { Brand } from './Brand'
import { Icon } from './Icon'
import './Header.css'

const LINKS: { label: string; view?: View }[] = [
  { label: 'Uji ulasan' },
  { label: 'Bandingkan model', view: 'performance' },
  { label: 'Peta sentimen', view: 'sentiment' },
  { label: 'Biaya', view: 'cost' },
]

interface Props {
  /** The workspace view currently shown, so the matching link can light up. */
  view: View
  onOpenView: (view: View) => void
  onOpenGuide: (trigger: HTMLElement) => void
}

/** Which section is under the header: the tester or the analytic workspace. */
function useSection() {
  const [section, setSection] = useState<'uji' | 'analisis'>('uji')
  useEffect(() => {
    const target = document.getElementById('analisis')
    if (!target) return
    // The workspace counts as current once its top passes the middle of the screen.
    const observer = new IntersectionObserver(([entry]) => setSection(entry.boundingClientRect.top < innerHeight / 2 ? 'analisis' : 'uji'), {
      rootMargin: '0px 0px -50% 0px',
      threshold: [0, 1],
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  return section
}

/**
 * A floating capsule: brand, section links and the guide. A dark copy of the
 * links sits on top, clipped to the current one, so the marker slides between
 * links and swaps their colour in one motion (as in the workspace tabs).
 */
export function Header({ view, onOpenView, onOpenGuide }: Props) {
  const section = useSection()
  const active = section === 'uji' ? 0 : LINKS.findIndex(link => link.view === view)
  const nav = useRef<HTMLElement>(null)
  const overlay = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const copy = overlay.current
    const links = nav.current?.querySelectorAll<HTMLAnchorElement>('a')
    if (!copy || !links) return
    const place = () => {
      const link = links[active]
      if (!link) {
        copy.style.clipPath = 'inset(50% 50% 50% 50% round 999px)'
        return
      }
      const right = copy.offsetWidth - link.offsetLeft - link.offsetWidth
      copy.style.clipPath = `inset(0 ${right}px 0 ${link.offsetLeft}px round 999px)`
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(nav.current!)
    return () => observer.disconnect()
  }, [active])

  return (
    <header className="site-header">
      <div className="page">
        <div className="site-header__bar">
          <Brand />
          <nav className="site-nav" aria-label="Menu utama" ref={nav}>
            {LINKS.map((link, i) => (
              <a
                key={link.label}
                href={link.view ? '#analisis' : '#uji'}
                aria-current={i === active ? 'location' : undefined}
                onClick={link.view ? () => onOpenView(link.view!) : undefined}
              >
                {link.label}
              </a>
            ))}
            <div className="site-nav__active" ref={overlay} aria-hidden="true">
              {LINKS.map(link => (
                <span key={link.label}>{link.label}</span>
              ))}
            </div>
          </nav>
          <button
            type="button"
            className="btn btn-ghost btn-sm site-header__guide"
            onClick={event => onOpenGuide(event.currentTarget)}
          >
            <Icon name="info" />
            <span className="site-header__guide-label">Cara membaca</span>
          </button>
        </div>
      </div>
    </header>
  )
}
