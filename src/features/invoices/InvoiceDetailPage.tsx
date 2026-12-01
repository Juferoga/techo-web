import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { portalApi } from '../../api/portalApi'
import type { InvoiceDetail, PaymentResult } from '../../api/types'
import { isTenantOf } from '../../session/roles'
import { useSession } from '../../session/SessionContext'
import { Details } from '../../shared/Details'
import { SuccessNotice } from '../../shared/Feedback'
import { formatDate, formatDateTime, formatMoney, formatPeriod } from '../../shared/format'
import { concepts, invoiceStatuses, paymentMethods } from '../../shared/labels'
import { PageHeading } from '../../shared/PageHeading'
import { ResourceView } from '../../shared/ResourceView'
import { StatusBadge } from '../../shared/StatusBadge'
import { useResource } from '../../shared/useResource'
import { useUnitNames, type UnitNamer } from '../leases/unitNames'
import { PaymentForm } from './PaymentForm'

const receiptPath = (paymentId: string) => `/pagos/${encodeURIComponent(paymentId)}/recibo`

function PaymentConfirmation({ result }: { result: PaymentResult }) {
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => container.current?.focus(), [result])
  return (
    <div ref={container} tabIndex={-1}>
      <SuccessNotice>
        <p className="notice-title">Pago registrado</p>
        <p>
          Pagaste {formatMoney(result.payment.amount)}. Saldo de la cuenta:{' '}
          {formatMoney(result.invoice.pendingAmount)}.
        </p>
        <Link to={receiptPath(result.payment.id)}>Ver el recibo {result.receipt.number}</Link>
      </SuccessNotice>
    </div>
  )
}

function InvoiceContent({ invoice, unitName }: { invoice: InvoiceDetail; unitName: UnitNamer }) {
  return (
    <>
      <section className="card" aria-labelledby="invoice-summary">
        <div className="card-header">
          <h2 id="invoice-summary">Cuenta de {formatPeriod(invoice.period)}</h2>
          <StatusBadge status={invoiceStatuses[invoice.status]} />
        </div>
        <p className="card-subtitle">{unitName(invoice)}</p>
        <Details
          entries={[
            ['Total', formatMoney(invoice.totalAmount)],
            ['Pagado', formatMoney(invoice.paidAmount)],
            ['Saldo', formatMoney(invoice.pendingAmount)],
            ['Emitida', formatDate(invoice.issueDate)],
            ['Vence', formatDate(invoice.dueDate)],
          ]}
        />
      </section>

      <section aria-labelledby="invoice-items">
        <h2 id="invoice-items">Conceptos</h2>
        <ul className="card amounts">
          {invoice.items.map((item) => (
            <li key={`${item.concept}-${item.description}`}>
              <span>
                <strong>{concepts[item.concept] ?? item.concept}</strong>
                {item.description && item.description !== concepts[item.concept] && (
                  <span className="muted"> {item.description}</span>
                )}
              </span>
              <span>{formatMoney(item.amount)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="invoice-payments">
        <h2 id="invoice-payments">Pagos registrados</h2>
        {invoice.payments.length === 0 ? (
          <p>Esta cuenta no tiene pagos.</p>
        ) : (
          <ul className="card amounts">
            {invoice.payments.map((payment) => (
              <li key={payment.id}>
                <span>
                  <strong>{formatMoney(payment.amount)}</strong>
                  <span className="muted">
                    {' '}
                    {paymentMethods[payment.method] ?? payment.method}, {formatDateTime(payment.paidAt)}
                  </span>
                </span>
                <Link to={receiptPath(payment.id)}>
                  Ver recibo
                  <span className="visually-hidden"> del pago de {formatMoney(payment.amount)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function InvoiceView({ invoiceId }: { invoiceId: string }) {
  const session = useSession()
  const unitName = useUnitNames()
  const resource = useResource(`invoice:${invoiceId}`, (signal) => portalApi.invoice(invoiceId, signal))
  const [result, setResult] = useState<PaymentResult>()

  function showPayment(paid: PaymentResult) {
    setResult(paid)
    resource.reload()
  }

  return (
    <>
      {result && <PaymentConfirmation result={result} />}
      <ResourceView resource={resource}>
        {(invoice) => (
          <>
            <InvoiceContent invoice={invoice} unitName={unitName} />
            {isTenantOf(session, invoice) && invoice.pendingAmount > 0 && !resource.loading && !resource.error && (
              <PaymentForm key={invoice.pendingAmount} invoice={invoice} onPaid={showPayment} />
            )}
          </>
        )}
      </ResourceView>
    </>
  )
}

export function InvoiceDetailPage() {
  const { invoiceId = '' } = useParams()
  return (
    <>
      <PageHeading title="Detalle de la cuenta">
        <Link to="/cuentas">Volver a las cuentas</Link>
      </PageHeading>
      <InvoiceView key={invoiceId} invoiceId={invoiceId} />
    </>
  )
}
