import { sourceName } from '../lib/data'
import { Brand } from './Brand'
import { Icon } from './Icon'
import './Footer.css'

/** Shows which backend served the statistics: local CSVs, bundled copy or Supabase. */
export function Footer({ source }: { source?: string }) {
  return (
    <footer className="site-footer">
      <div className="page site-footer__row">
        <Brand />
        <span className="site-footer__source">{source ? 'Sumber statistik · ' + sourceName(source) : ''}</span>
        <a className="site-footer__top" href="#uji">
          Kembali ke atas
          <Icon name="up" />
        </a>
      </div>
    </footer>
  )
}
