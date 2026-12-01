import { Link } from 'react-router'
import type { Lease } from '../../api/types'
import { useSession } from '../../session/SessionContext'
import { Details } from '../../shared/Details'
import { formatDate, formatMoney } from '../../shared/format'
import { leaseStatuses } from '../../shared/labels'
import { StatusBadge } from '../../shared/StatusBadge'
import { leaseTitle } from './unitNames'

export function LeaseCard({ lease }: { lease: Lease }) {
  const session = useSession()
  const tenant: [string, string][] =
    lease.ownerUserId === session.userId ? [['Inquilino', lease.tenantUserId]] : []
  return (
    <article className="card">
      <div className="card-header">
        <h3>
          <Link to={`/contratos/${encodeURIComponent(lease.id)}`}>{leaseTitle(lease)}</Link>
        </h3>
        <StatusBadge status={leaseStatuses[lease.status]} />
      </div>
      <Details
        entries={[
          ['Canon mensual', formatMoney(lease.rentAmount)],
          ['Día de pago', `${lease.paymentDay} de cada mes`],
          ['Vigencia', `${formatDate(lease.startDate)} a ${formatDate(lease.endDate)}`],
          ...tenant,
        ]}
      />
    </article>
  )
}
