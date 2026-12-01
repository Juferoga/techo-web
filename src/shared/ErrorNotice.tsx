import type { ApiError } from '../api/errors'

interface ErrorNoticeProps {
  error: ApiError
  onRetry?: () => void
  hint?: string
}

export function ErrorNotice({ error, onRetry, hint }: ErrorNoticeProps) {
  const sessionEnded = error.status === 401
  return (
    <div className="notice notice-danger" role="alert">
      <p className="notice-title">{error.title}</p>
      {error.detail !== error.title && <p>{error.detail}</p>}
      {error.errors.length > 0 && (
        <ul>
          {error.errors.map((fieldError) => (
            <li key={`${fieldError.field}-${fieldError.message}`}>{fieldError.message}</li>
          ))}
        </ul>
      )}
      {hint && <p>{hint}</p>}
      {error.requestId && <p className="notice-reference">Referencia para soporte: {error.requestId}</p>}
      {sessionEnded ? (
        <button type="button" className="button" onClick={() => window.location.reload()}>
          Iniciar sesión
        </button>
      ) : (
        onRetry && (
          <button type="button" className="button button-secondary" onClick={onRetry}>
            Reintentar
          </button>
        )
      )}
    </div>
  )
}
