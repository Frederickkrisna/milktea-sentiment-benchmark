import { type KeyboardEvent, useLayoutEffect, useRef } from 'react'
import { type View, VIEWS } from '../lib/views'

interface Props {
  active: View
  onSelect: (view: View) => void
  panelId: string
}

/**
 * Segmented pill tabs. A dark copy of the row sits on top, clipped to the active
 * tab; moving the clip slides the pill and swaps the label colour in one motion.
 * Arrow keys, Home and End move between tabs (roving tabindex).
 */
export function Tabs({ active, onSelect, panelId }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const overlay = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const tab = list.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')
    const copy = overlay.current
    if (!tab || !copy) return
    const place = () => {
      const left = tab.offsetLeft
      const right = copy.offsetWidth - left - tab.offsetWidth
      copy.style.clipPath = `inset(4px ${right}px 4px ${left}px round 999px)`
    }
    place()
    // Keep the active tab visible when the row scrolls on small screens. Only the
    // row scrolls: scrollIntoView would also move the page on first load.
    const row = list.current!
    if (tab.offsetLeft < row.scrollLeft) row.scrollLeft = tab.offsetLeft - 4
    else if (tab.offsetLeft + tab.offsetWidth > row.scrollLeft + row.clientWidth)
      row.scrollLeft = tab.offsetLeft + tab.offsetWidth - row.clientWidth + 4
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
      <div className="tabs__active" ref={overlay} aria-hidden="true">
        {VIEWS.map(v => (
          <span key={v.id}>{v.label}</span>
        ))}
      </div>
    </div>
  )
}
