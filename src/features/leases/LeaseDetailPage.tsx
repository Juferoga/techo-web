import { Link, useParams } from 'react-router'
import { portalApi } from '../../api/portalApi'
import type { LeaseDetail } from '../../api/types'
import { Details } from '../../shared/Details'
import { formatDate, formatMoney } from '../../shared/format'
import { documentKinds, leaseStatuses } from '../../shared/labels'
import { PageHeading } from '../../shared/PageHeading'
import { ResourceView } from '../../shared/ResourceView'
import { StatusBadge } from '../../shared/StatusBadge'
import { useResource } from '../../shared/useResource'
import { leaseTitle } from './unitNames'

function LeaseContent({ lease }: { lease: LeaseDetail }) {
  return (
    <>
      <section className="card" aria-labelledby="lease-terms">
        <div className="card-header">
          <h2 id="lease-terms">{leaseTitle(lease)}</h2>
          <StatusBadge status={leaseStatuses[lease.status]} />
        </div>
        <Details
          entries={[
            ['Canon mensual', formatMoney(lease.rentAmount)],
            ['Día de pago', `${lease.paymentDay} de cada mes`],
            ['Inicio', formatDate(lease.startDate)],
            ['Fin', formatDate(lease.endDate)],
            ['Inquilino', lease.tenantUserId],
            ['Propietario', lease.ownerUserId],
          ]}
        />
      </section>

      <section aria-labelledby="lease-guarantors">
        <h2 id="lease-guarantors">Codeudores</h2>
        {lease.guarantors.length === 0 ? (
          <p>Este contrato no tiene codeudores registrados.</p>
        ) : (
          <ul className="card-list">
            {lease.guarantors.map((guarantor) => (
              <li key={guarantor.documentNumber} className="card">
                <h3>{guarantor.fullName}</h3>
                <Details
                  entries={[
                    ['Documento', guarantor.documentNumber],
                    ['Teléfono', guarantor.phone],
                    ['Correo', guarantor.email],
                  ]}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="lease-increases">
        <h2 id="lease-increases">Reajustes del canon</h2>
        {lease.rentChanges.length === 0 ? (
          <p>El canon no ha tenido reajustes.</p>
        ) : (
          <ul className="card-list">
            {lease.rentChanges.map((change) => (
              <li key={change.effectiveDate} className="card">
                <p>
                  Desde el {formatDate(change.effectiveDate)}, con el IPC de {change.ipcYear}: de{' '}
                  {formatMoney(change.previousAmount)} a <strong>{formatMoney(change.newAmount)}</strong>.
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="lease-documents">
        <h2 id="lease-documents">Documentos</h2>
        {lease.documents.length === 0 ? (
          <p>No hay documentos cargados.</p>
        ) : (
          <>
            <ul className="card-list">
              {lease.documents.map((document) => (
                <li key={document.id} className="card">
                  <p>
                    <strong>{documentKinds[document.kind] ?? document.kind}:</strong> {document.fileName}, cargado el{' '}
                    {formatDate(document.createdAt.slice(0, 10))}
                  </p>
                </li>
              ))}
            </ul>
            <p>Desde el portal puedes ver la lista, pero no descargar los archivos.</p>
          </>
        )}
      </section>
    </>
  )
}

export function LeaseDetailPage() {
  const { leaseId = '' } = useParams()
  const resource = useResource(`lease:${leaseId}`, (signal) => portalApi.lease(leaseId, signal))
  return (
    <>
      <PageHeading title="Detalle del contrato">
        <Link to="/contratos">Volver a mis contratos</Link>
      </PageHeading>
      <ResourceView resource={resource}>{(lease) => <LeaseContent lease={lease} />}</ResourceView>
    </>
  )
}
