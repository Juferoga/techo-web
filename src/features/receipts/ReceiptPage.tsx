import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { portalApi } from '../../api/portalApi'
import type { Receipt } from '../../api/types'
import { receiptStatuses } from '../../shared/labels'
import { PageHeading } from '../../shared/PageHeading'
import { ResourceView } from '../../shared/ResourceView'
import { safeWebUrl } from '../../shared/safeUrl'
import { StatusBadge } from '../../shared/StatusBadge'
import { useResource } from '../../shared/useResource'

export const receiptPollingMillis = 3000
export const receiptPollingLimit = 10

function ReceiptState({ receipt, waiting }: { receipt: Receipt; waiting: boolean }) {
  const downloadUrl = safeWebUrl(receipt.downloadUrl)
  if (receipt.status === 'FAILED') {
    return <p>No se pudo generar el documento. Tu pago sigue registrado; vuelve a consultar más tarde.</p>
  }
  if (receipt.status === 'REQUESTED') {
    return (
      <p>
        {waiting
          ? 'Estamos preparando el documento. Esta pantalla se actualiza sola.'
          : 'El documento está tardando más de lo normal. Actualiza en un momento.'}
      </p>
    )
  }
  if (!downloadUrl) return <p>El recibo está listo, pero no llegó el enlace de descarga. Actualiza la pantalla.</p>
  return (
    <>
      <p>El enlace de descarga vence pronto. Si deja de funcionar, actualiza la pantalla.</p>
      <a className="button" href={downloadUrl} target="_blank" rel="noopener noreferrer">
        Descargar recibo en PDF
        <span className="visually-hidden"> (se abre en otra pestaña)</span>
      </a>
    </>
  )
}

function ReceiptView({ paymentId }: { paymentId: string }) {
  const resource = useResource(`receipt:${paymentId}`, (signal) => portalApi.receipt(paymentId, signal))
  const [checks, setChecks] = useState(0)
  const { data, loading, reload } = resource
  const waiting = checks < receiptPollingLimit

  useEffect(() => {
    if (data?.status !== 'REQUESTED' || loading || !waiting) return
    const timer = setTimeout(() => {
      setChecks((current) => current + 1)
      reload()
    }, receiptPollingMillis)
    return () => clearTimeout(timer)
  }, [data, loading, waiting, reload])

  return (
    <ResourceView resource={resource}>
      {(receipt) => (
        <section className="card" aria-labelledby="receipt-number">
          <div className="card-header">
            <h2 id="receipt-number">Recibo {receipt.number}</h2>
            <span role="status">
              <StatusBadge status={receiptStatuses[receipt.status]} />
            </span>
          </div>
          <ReceiptState receipt={receipt} waiting={waiting} />
          <p>
            <button type="button" className="button button-secondary" onClick={reload} aria-disabled={loading}>
              Actualizar
            </button>
          </p>
        </section>
      )}
    </ResourceView>
  )
}

export function ReceiptPage() {
  const { paymentId = '' } = useParams()
  return (
    <>
      <PageHeading title="Recibo de pago">
        <Link to="/cuentas">Volver a las cuentas</Link>
      </PageHeading>
      <ReceiptView key={paymentId} paymentId={paymentId} />
    </>
  )
}
