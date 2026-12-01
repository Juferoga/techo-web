import type { ReactNode } from 'react'
import { ErrorNotice } from './ErrorNotice'
import { Loading } from './Feedback'
import type { Resource } from './useResource'

interface ResourceViewProps<T> {
  resource: Resource<T>
  children: (data: T) => ReactNode
}

export function ResourceView<T>({ resource, children }: ResourceViewProps<T>) {
  const { data, error, loading, reload } = resource
  return (
    <div aria-busy={loading}>
      {error && !loading && <ErrorNotice error={error} onRetry={reload} />}
      {data === undefined ? loading && <Loading /> : children(data)}
    </div>
  )
}
