import type { ReactNode } from 'react'

export function Details({ entries }: { entries: [string, ReactNode][] }) {
  return (
    <dl className="details">
      {entries.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
