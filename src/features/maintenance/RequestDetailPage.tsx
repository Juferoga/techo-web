import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { portalApi } from '../../api/portalApi'
import type { Attachment, RequestDetail, StatusChange } from '../../api/types'
import type { UploadSummary } from '../../api/uploads'
import { isAssignedTechnician, isTenantOf } from '../../session/roles'
import { useSession } from '../../session/SessionContext'
import { Details } from '../../shared/Details'
import { SuccessNotice } from '../../shared/Feedback'
import { formatDateTime } from '../../shared/format'
import { attachmentKinds, categories, channels, priorities, requestStatuses } from '../../shared/labels'
import { PageHeading } from '../../shared/PageHeading'
import { ResourceView } from '../../shared/ResourceView'
import { safeWebUrl } from '../../shared/safeUrl'
import { StatusBadge } from '../../shared/StatusBadge'
import { useResource } from '../../shared/useResource'
import { useUnitNames } from '../leases/unitNames'
import { TechnicianActions } from './TechnicianActions'
import { TenantActions } from './TenantActions'
import { UploadReport } from './UploadReport'

function Photos({ attachments }: { attachments: Attachment[] }) {
  if (attachments.length === 0) return <p>No hay fotos.</p>
  return (
    <ul className="photos">
      {attachments.map((attachment, index) => {
        const url = safeWebUrl(attachment.url)
        const name = `${attachmentKinds[attachment.kind] ?? attachment.kind}, foto ${index + 1}`
        return (
          <li key={attachment.id}>
            <figure>
              {url && (
                <a href={url} target="_blank" rel="noopener noreferrer">
                  <img src={url} alt={`${name} (ampliar en otra pestaña)`} loading="lazy" />
                </a>
              )}
              <figcaption>{name}</figcaption>
            </figure>
          </li>
        )
      })}
    </ul>
  )
}

function History({ changes, userId }: { changes: StatusChange[]; userId: string }) {
  return (
    <ol className="timeline">
      {changes.map((change) => (
        <li key={`${change.changedAt}-${change.toStatus}`}>
          <p>
            <strong>{requestStatuses[change.toStatus]?.text ?? change.toStatus}</strong>
            <span className="muted">
              {' '}
              {formatDateTime(change.changedAt)}, por {change.changedBy === userId ? 'ti' : change.changedBy}
            </span>
          </p>
          {change.note && <p>{change.note}</p>}
        </li>
      ))}
    </ol>
  )
}

interface ArrivalState {
  created?: boolean
  uploads?: UploadSummary
}

function RequestView({ requestId }: { requestId: string }) {
  const session = useSession()
  const unitName = useUnitNames()
  const arrival = (useLocation().state ?? {}) as ArrivalState
  const resource = useResource(`request:${requestId}`, (signal) => portalApi.maintenanceRequest(requestId, signal))
  const [announcement, setAnnouncement] = useState<string>()
  const announcementRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (announcement) announcementRef.current?.focus()
  }, [announcement])

  function reloadWith(message?: string) {
    if (message) setAnnouncement(message)
    resource.reload()
  }

  function show(updated: RequestDetail, message: string) {
    resource.replace(updated)
    setAnnouncement(message)
  }

  return (
    <>
      {arrival.created && <SuccessNotice>Creamos tu solicitud.</SuccessNotice>}
      {arrival.uploads && <UploadReport summary={arrival.uploads} />}
      {announcement && (
        <div ref={announcementRef} tabIndex={-1}>
          <SuccessNotice>{announcement}</SuccessNotice>
        </div>
      )}
      <ResourceView resource={resource}>
        {(request) => (
          <>
            <section className="card" aria-labelledby="request-summary">
              <div className="card-header">
                <h2 id="request-summary">
                  {categories[request.category] ?? request.category}: {unitName(request)}
                </h2>
                <StatusBadge status={requestStatuses[request.status]} />
              </div>
              <p className="preserve-lines">{request.description}</p>
              <Details
                entries={[
                  ['Prioridad', priorities[request.priority] ?? request.priority],
                  ['Creada', formatDateTime(request.createdAt)],
                  ['Origen', channels[request.channel] ?? request.channel],
                  ['Inquilino', request.tenantUserId],
                  ['Técnico', request.technicianUserId ?? 'Sin asignar'],
                  ...(request.closedAt ? [['Cerrada', formatDateTime(request.closedAt)] as [string, string]] : []),
                ]}
              />
              {request.closingNotes && (
                <p className="preserve-lines">
                  <strong>Notas de cierre:</strong> {request.closingNotes}
                </p>
              )}
              <p>
                <button type="button" className="button button-secondary" onClick={resource.reload} aria-disabled={resource.loading}>
                  Actualizar estado
                </button>
              </p>
            </section>

            {isAssignedTechnician(session, request) && (
              <TechnicianActions request={request} onUpdated={show} onStale={resource.reload} />
            )}
            {isTenantOf(session, request) && <TenantActions request={request} onChanged={reloadWith} />}

            <section aria-labelledby="request-photos-title">
              <h2 id="request-photos-title">Fotos</h2>
              <Photos attachments={request.attachments} />
            </section>

            <section aria-labelledby="request-history">
              <h2 id="request-history">Historial de estados</h2>
              <History changes={request.history} userId={session.userId} />
            </section>
          </>
        )}
      </ResourceView>
    </>
  )
}

export function RequestDetailPage() {
  const { requestId = '' } = useParams()
  return (
    <>
      <PageHeading title="Solicitud de mantenimiento">
        <Link to="/mantenimiento">Volver a mantenimiento</Link>
      </PageHeading>
      <RequestView key={requestId} requestId={requestId} />
    </>
  )
}
