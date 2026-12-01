import { Link } from 'react-router'
import type { Invoice } from '../../api/types'
import { Details } from '../../shared/Details'
import { formatDate, formatMoney, formatPeriod } from '../../shared/format'
import { invoiceStatuses } from '../../shared/labels'
import { StatusBadge } from '../../shared/StatusBadge'

export function InvoiceCard({ invoice, unitName }: { invoice: Invoice; unitName: string }) {
  return (
    <article className="card">
      <div className="card-header">
        <h3>
          <Link to={`/cuentas/${encodeURIComponent(invoice.id)}`}>Cuenta de {formatPeriod(invoice.period)}</Link>
        </h3>
        <StatusBadge status={invoiceStatuses[invoice.status]} />
      </div>
      <p className="card-subtitle">{unitName}</p>
      <Details
        entries={[
          ['Total', formatMoney(invoice.totalAmount)],
          ['Saldo', formatMoney(invoice.pendingAmount)],
          ['Vence', formatDate(invoice.dueDate)],
        ]}
      />
    </article>
  )
}
