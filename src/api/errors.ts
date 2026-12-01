export interface FieldError {
  field: string
  message: string
}

export interface Problem {
  status: number
  title: string
  detail: string
  code?: string
  requestId?: string
  errors: FieldError[]
}

export class ApiError extends Error implements Problem {
  readonly status: number
  readonly title: string
  readonly detail: string
  readonly code?: string
  readonly requestId?: string
  readonly errors: FieldError[]

  constructor(problem: Problem) {
    super(problem.detail || problem.title)
    this.name = 'ApiError'
    this.status = problem.status
    this.title = problem.title
    this.detail = problem.detail
    this.code = problem.code
    this.requestId = problem.requestId
    this.errors = problem.errors
  }
}

const fallbacks: Record<number, [string, string]> = {
  0: ['Sin conexión', 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'],
  401: ['Tu sesión terminó', 'Inicia sesión de nuevo para continuar.'],
  403: ['Sin permiso', 'Tu cuenta no puede hacer esta acción.'],
  404: ['No encontrado', 'No encontramos lo que buscas.'],
  409: ['Conflicto', 'La operación no se puede hacer en el estado actual.'],
  422: ['No se pudo completar', 'Revisa los datos e inténtalo de nuevo.'],
}

const unavailable: [string, string] = [
  'Servicio no disponible',
  'El servicio no respondió como esperábamos. Inténtalo de nuevo en un momento.',
]

export function fallbackError(status: number, requestId?: string): ApiError {
  const [title, detail] = fallbacks[status] ?? unavailable
  return new ApiError({ status, title, detail, requestId, errors: [] })
}

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined
}

function fieldErrorsOf(value: unknown): FieldError[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry) => {
    const message = textOf(entry?.message)
    return message ? [{ field: textOf(entry?.field) ?? '', message }] : []
  })
}

export function problemError(status: number, body: unknown, requestId?: string): ApiError {
  const fallback = fallbackError(status, requestId)
  if (typeof body !== 'object' || body === null) return fallback
  const problem = body as Record<string, unknown>
  return new ApiError({
    status,
    title: textOf(problem.title) ?? fallback.title,
    detail: textOf(problem.detail) ?? fallback.detail,
    code: textOf(problem.code),
    requestId: textOf(problem.requestId) ?? requestId,
    errors: fieldErrorsOf(problem.errors),
  })
}

export function toApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : fallbackError(-1)
}
