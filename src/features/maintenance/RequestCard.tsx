import { Link } from 'react-router'
import type { MaintenanceRequest } from '../../api/types'
import { Details } from '../../shared/Details'
import { formatDateTime } from '../../shared/format'
import { categories, priorities, requestStatuses } from '../../shared/labels'
import { StatusBadge } from '../../shared/StatusBadge'

export function RequestCard({ request, unitName }: { request: MaintenanceRequest; unitName: string }) {
  return (
    <article className="card">
      <div className="card-header">
        <h3>
          <Link to={`/mantenimiento/${encodeURIComponent(request.id)}`}>
            {categories[request.category] ?? request.category}: {unitName}
          </Link>
        </h3>
        <StatusBadge status={requestStatuses[request.status]} />
      </div>
      <p className="card-excerpt">{request.description}</p>
      <Details
        entries={[
          ['Prioridad', priorities[request.priority] ?? request.priority],
          ['Creada', formatDateTime(request.createdAt)],
        ]}
      />
    </article>
  )
}
