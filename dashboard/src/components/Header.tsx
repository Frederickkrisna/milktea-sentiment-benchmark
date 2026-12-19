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
  onOpenView: (view: View) => void
  onOpenGuide: (trigger: HTMLElement) => void
}

export function Header({ onOpenView, onOpenGuide }: Props) {
  return (
    <header className="site-header">
      <div className="page site-header__row">
        <Brand />
        <nav className="site-nav" aria-label="Menu utama">
          {LINKS.map(link => (
            <a
              key={link.label}
              href={link.view ? '#analisis' : '#uji'}
              onClick={link.view ? () => onOpenView(link.view!) : undefined}
            >
              {link.label}
            </a>
          ))}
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
    </header>
  )
}
