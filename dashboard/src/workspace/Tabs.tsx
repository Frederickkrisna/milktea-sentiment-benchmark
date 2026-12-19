import { type KeyboardEvent, useLayoutEffect, useRef } from 'react'
import { type View, VIEWS } from '../lib/views'

interface Props {
  active: View
  onSelect: (view: View) => void
  panelId: string
}

/**
 * Segmented tabs with a sliding underline. The underline moves with transform
 * only; arrow keys, Home and End move between tabs (roving tabindex).
 */
export function Tabs({ active, onSelect, panelId }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const indicator = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const tab = list.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')
    const bar = indicator.current
    if (!tab || !bar) return
    const place = () => {
      bar.style.transform = `translateX(${tab.offsetLeft}px) scaleX(${tab.offsetWidth})`
    }
    place()
    // Keep the active tab visible when the row scrolls on small screens.
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    const observer = new ResizeObserver(place)
    observer.observe(list.current!)
    return () => observer.disconnect()
  }, [active])

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = VIEWS.findIndex(v => v.id === active)
    const last = VIEWS.length - 1
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index ? index - 1 : last, Home: 0, End: last }[
      event.key
    ]
    if (next === undefined) return
    event.preventDefault()
    onSelect(VIEWS[next].id)
    list.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus()
  }

  return (
    <div className="tabs" role="tablist" aria-label="Tampilan analitik" ref={list} onKeyDown={onKeyDown}>
      {VIEWS.map(v => (
        <button
          key={v.id}
          type="button"
          role="tab"
          id={'tab-' + v.id}
          aria-selected={v.id === active}
          aria-controls={panelId}
          tabIndex={v.id === active ? 0 : -1}
          onClick={() => onSelect(v.id)}
        >
          {v.label}
        </button>
      ))}
      <span className="tabs__indicator" ref={indicator} aria-hidden="true" />
    </div>
  )
}
