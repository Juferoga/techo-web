import { useEffect, useRef, useState } from 'react'
import { toApiError, type ApiError } from '../../api/errors'
import { portalApi } from '../../api/portalApi'
import type { RequestDetail, RequestStatus } from '../../api/types'
import { ErrorNotice } from '../../shared/ErrorNotice'
import { PhotoUploader } from './PhotoUploader'

const cancellable: RequestStatus[] = ['OPEN', 'ASSIGNED']
const acceptsPhotos: RequestStatus[] = ['OPEN', 'ASSIGNED', 'IN_PROGRESS']

interface TenantActionsProps {
  request: RequestDetail
  onChanged: (announcement?: string) => void
}

function Cancellation({ request, onChanged }: TenantActionsProps) {
  const [confirming, setConfirming] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<ApiError>()
  const inFlight = useRef(false)
  const keepButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (confirming) keepButton.current?.focus()
  }, [confirming])

  async function cancel() {
    if (inFlight.current) return
    inFlight.current = true
    setSending(true)
    setError(undefined)
    try {
      await portalApi.cancelRequest(request.id)
      onChanged('Cancelaste la solicitud.')
    } catch (failure) {
      const apiError = toApiError(failure)
      setError(apiError)
      if (apiError.status === 409) onChanged()
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  return (
    <>
      {error && <ErrorNotice error={error} />}
      {confirming ? (
        <div role="group" aria-labelledby="cancel-question">
          <p id="cancel-question">¿Seguro que quieres cancelar esta solicitud? No se puede deshacer.</p>
          <div className="button-row">
            <button type="button" className="button" onClick={cancel} aria-disabled={sending}>
              Sí, cancelar
            </button>
            <button type="button" className="button button-secondary" ref={keepButton} onClick={() => setConfirming(false)}>
              No, conservar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="button button-secondary" onClick={() => setConfirming(true)}>
          Cancelar solicitud
        </button>
      )}
    </>
  )
}

export function TenantActions({ request, onChanged }: TenantActionsProps) {
  if (!acceptsPhotos.includes(request.status)) return null
  return (
    <section className="card" aria-labelledby="tenant-actions">
      <h2 id="tenant-actions">Tus acciones</h2>
      <PhotoUploader requestId={request.id} kind="REPORT" label="Agregar fotos del problema" onUploaded={() => onChanged()} />
      {cancellable.includes(request.status) && (
        <div className="separated">
          <Cancellation request={request} onChanged={onChanged} />
        </div>
      )}
    </section>
  )
}
