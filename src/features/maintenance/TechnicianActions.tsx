import { useRef, useState, type FormEvent } from 'react'
import { toApiError, type ApiError } from '../../api/errors'
import { portalApi } from '../../api/portalApi'
import type { RequestDetail } from '../../api/types'
import { ErrorNotice } from '../../shared/ErrorNotice'
import { PhotoUploader } from './PhotoUploader'

interface TechnicianActionsProps {
  request: RequestDetail
  onUpdated: (request: RequestDetail, announcement: string) => void
  onStale: () => void
}

export function TechnicianActions({ request, onUpdated, onStale }: TechnicianActionsProps) {
  const [notes, setNotes] = useState('')
  const [notesProblem, setNotesProblem] = useState<string>()
  const [evidenceMissing, setEvidenceMissing] = useState(false)
  const [error, setError] = useState<ApiError>()
  const [sending, setSending] = useState(false)
  const inFlight = useRef(false)
  const notesInput = useRef<HTMLTextAreaElement>(null)
  const hasEvidence = request.attachments.some((attachment) => attachment.kind === 'EVIDENCE')

  async function run(action: () => Promise<RequestDetail>, announcement: string) {
    if (inFlight.current) return
    inFlight.current = true
    setSending(true)
    setError(undefined)
    try {
      onUpdated(await action(), announcement)
    } catch (failure) {
      const apiError = toApiError(failure)
      setError(apiError)
      if (apiError.status === 409) onStale()
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  function close(event: FormEvent) {
    event.preventDefault()
    const problem = notes.trim() ? undefined : 'Escribe las notas de cierre.'
    setNotesProblem(problem)
    setEvidenceMissing(!hasEvidence)
    if (problem) notesInput.current?.focus()
    if (problem || !hasEvidence) return
    void run(() => portalApi.closeRequest(request.id, notes.trim()), 'Cerraste la solicitud.')
  }

  const serverNotesProblem = error?.errors.find((entry) => entry.field === 'closingNotes')?.message
  const shownNotesProblem = notesProblem ?? serverNotesProblem

  if (request.status !== 'ASSIGNED' && request.status !== 'IN_PROGRESS') return null

  return (
    <section className="card" aria-labelledby="technician-actions">
      <h2 id="technician-actions">Trabajo técnico</h2>
      {error && <ErrorNotice error={error} />}
      {request.status === 'ASSIGNED' ? (
        <button
          type="button"
          className="button"
          aria-disabled={sending}
          onClick={() => void run(() => portalApi.startRequest(request.id), 'Iniciaste el trabajo.')}
        >
          Iniciar trabajo
        </button>
      ) : (
        <>
          <PhotoUploader requestId={request.id} kind="EVIDENCE" label="Fotos de evidencia" onUploaded={onStale} />
          <form className="separated" onSubmit={close} noValidate>
            <div className="field">
              <label htmlFor="closing-notes">Notas de cierre</label>
              <textarea
                id="closing-notes"
                ref={notesInput}
                rows={4}
                required
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                aria-invalid={shownNotesProblem ? true : undefined}
                aria-describedby={shownNotesProblem ? 'closing-notes-problem' : undefined}
              />
              {shownNotesProblem && (
                <p className="field-problem" id="closing-notes-problem" role={notesProblem ? 'alert' : undefined}>
                  {shownNotesProblem}
                </p>
              )}
            </div>
            {evidenceMissing && !hasEvidence && (
              <p className="field-problem" role="alert">
                Antes de cerrar, sube al menos una foto como evidencia.
              </p>
            )}
            <button type="submit" className="button" aria-disabled={sending}>
              Cerrar solicitud
            </button>
          </form>
        </>
      )}
    </section>
  )
}
