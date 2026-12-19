import type { ReactNode } from 'react'

/** Bold lead followed by its explanation, the insight pattern of every view. */
export function Tip({ lead, children }: { lead: string; children: ReactNode }) {
  return (
    <>
      <strong>{lead}</strong> {children}
    </>
  )
}
