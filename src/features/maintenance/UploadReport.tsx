import type { UploadSummary } from '../../api/uploads'

export function UploadReport({ summary }: { summary: UploadSummary }) {
  if (summary.uploaded === 0 && summary.failures.length === 0) return null
  const failed = summary.failures.length > 0
  return (
    <div className={`notice ${failed ? 'notice-danger' : 'notice-success'}`} role={failed ? 'alert' : 'status'}>
      {summary.uploaded > 0 && (
        <p>{summary.uploaded === 1 ? 'Se subió 1 foto.' : `Se subieron ${summary.uploaded} fotos.`}</p>
      )}
      {failed && (
        <>
          <p className="notice-title">Algunas fotos no se subieron. Puedes intentarlo de nuevo.</p>
          <ul>
            {summary.failures.map((failure) => (
              <li key={failure.fileName}>
                {failure.fileName}: {failure.message}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
