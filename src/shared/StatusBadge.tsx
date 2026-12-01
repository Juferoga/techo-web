import type { StatusLabel } from './labels'

export function StatusBadge({ status }: { status: StatusLabel | undefined }) {
  const { text, tone } = status ?? { text: 'Desconocido', tone: 'neutral' }
  return <span className={`badge badge-${tone}`}>{text}</span>
}
