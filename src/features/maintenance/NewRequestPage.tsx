import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { toApiError, type ApiError } from '../../api/errors'
import { portalApi } from '../../api/portalApi'
import type { Category, Lease, Priority } from '../../api/types'
import { uploadPhotos } from '../../api/uploads'
import { isTenantOf } from '../../session/roles'
import { useSession } from '../../session/SessionContext'
import { ErrorNotice } from '../../shared/ErrorNotice'
import { EmptyState } from '../../shared/Feedback'
import { categories, priorities } from '../../shared/labels'
import { PageHeading } from '../../shared/PageHeading'
import { ResourceView } from '../../shared/ResourceView'
import { useResource } from '../../shared/useResource'
import { leaseTitle, maximumPageSize } from '../leases/unitNames'
import { PhotoField, photoProblem } from './PhotoField'

type Fields = 'leaseId' | 'category' | 'description'

function RequestForm({ leases }: { leases: Lease[] }) {
  const navigate = useNavigate()
  const [leaseId, setLeaseId] = useState(leases.length === 1 ? leases[0].id : '')
  const [category, setCategory] = useState<Category | ''>('')
  const [priority, setPriority] = useState<Priority>('MEDIUM')
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [problems, setProblems] = useState<Partial<Record<Fields | 'photos', string>>>({})
  const [error, setError] = useState<ApiError>()
  const [progress, setProgress] = useState<string>()
  const inFlight = useRef(false)
  const mounted = useRef(true)
  const form = useRef<HTMLFormElement>(null)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const problemOf = (field: Fields) =>
    problems[field] ?? error?.errors.find((entry) => entry.field === field)?.message

  const describe = (field: Fields) => ({
    'aria-invalid': problemOf(field) ? true : undefined,
    'aria-describedby': problemOf(field) ? `request-${field}-problem` : undefined,
  })

  const problemText = (field: Fields) =>
    problemOf(field) && (
      <p className="field-problem" id={`request-${field}-problem`}>
        {problemOf(field)}
      </p>
    )

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (inFlight.current) return
    const found = {
      leaseId: leaseId ? undefined : 'Elige el contrato.',
      category: category ? undefined : 'Elige una categoría.',
      description: description.trim() ? undefined : 'Describe qué pasa.',
      photos: photoProblem(files),
    }
    setProblems(found)
    if (!category || Object.values(found).some(Boolean)) {
      const firstInvalid = Object.entries(found).find(([, problem]) => problem)?.[0]
      form.current?.querySelector<HTMLElement>(`#request-${firstInvalid}`)?.focus()
      return
    }
    inFlight.current = true
    setError(undefined)
    setProgress('Enviando la solicitud')
    try {
      const created = await portalApi.createMaintenanceRequest({
        leaseId,
        category,
        priority,
        description: description.trim(),
      })
      const uploads = await uploadPhotos(created.id, 'REPORT', files, (current, total) =>
        setProgress(`Subiendo foto ${current} de ${total}`),
      )
      if (mounted.current) {
        navigate(`/mantenimiento/${encodeURIComponent(created.id)}`, { state: { created: true, uploads } })
      }
    } catch (failure) {
      inFlight.current = false
      setProgress(undefined)
      setError(toApiError(failure))
    }
  }

  const outcomeUnknown = error && (error.status <= 0 || error.status >= 500)

  return (
    <form ref={form} className="card" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="request-leaseId">Contrato</label>
        <select id="request-leaseId" required value={leaseId} onChange={(event) => setLeaseId(event.target.value)} {...describe('leaseId')}>
          <option value="">Elige un contrato</option>
          {leases.map((lease) => (
            <option key={lease.id} value={lease.id}>
              {leaseTitle(lease)}
            </option>
          ))}
        </select>
        {problemText('leaseId')}
      </div>
      <div className="field">
        <label htmlFor="request-category">Categoría</label>
        <select id="request-category" required value={category} onChange={(event) => setCategory(event.target.value as Category)} {...describe('category')}>
          <option value="">Elige una categoría</option>
          {Object.entries(categories).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {problemText('category')}
      </div>
      <div className="field">
        <label htmlFor="request-priority">Prioridad</label>
        <select id="request-priority" value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
          {Object.entries(priorities).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="request-description">Descripción</label>
        <textarea id="request-description" rows={5} required value={description} onChange={(event) => setDescription(event.target.value)} {...describe('description')} />
        {problemText('description')}
      </div>
      <PhotoField id="request-photos" label="Fotos (opcional)" problem={problems.photos} onChange={setFiles} />
      {error && (
        <ErrorNotice
          error={error}
          hint={outcomeUnknown ? 'Antes de enviarla otra vez, revisa en Mantenimiento si la solicitud quedó creada.' : undefined}
        />
      )}
      <p role="status">{progress}</p>
      <button type="submit" className="button" aria-disabled={progress !== undefined}>
        Crear solicitud
      </button>
    </form>
  )
}

export function NewRequestPage() {
  const session = useSession()
  const resource = useResource('rentable-leases', (signal) => portalApi.leases(0, maximumPageSize, signal))
  return (
    <>
      <PageHeading title="Nueva solicitud">
        <Link to="/mantenimiento">Volver a mantenimiento</Link>
      </PageHeading>
      <ResourceView resource={resource}>
        {(page) => {
          const active = page.items.filter((lease) => lease.status === 'ACTIVE' && isTenantOf(session, lease))
          return active.length === 0 ? (
            <EmptyState title="No tienes contratos activos.">
              <p>Necesitas un contrato activo para pedir mantenimiento.</p>
            </EmptyState>
          ) : (
            <RequestForm leases={active} />
          )
        }}
      </ResourceView>
    </>
  )
}
