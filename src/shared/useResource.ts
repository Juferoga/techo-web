import { useCallback, useEffect, useEffectEvent, useState } from 'react'
import { toApiError, type ApiError } from '../api/errors'

interface Snapshot<T> {
  key: string
  data?: T
  error?: ApiError
  loading: boolean
}

export interface Resource<T> {
  data?: T
  error?: ApiError
  loading: boolean
  reload: () => void
  replace: (data: T) => void
}

export function useResource<T>(key: string, load: (signal: AbortSignal) => Promise<T>): Resource<T> {
  const [version, setVersion] = useState(0)
  const [snapshot, setSnapshot] = useState<Snapshot<T>>({ key, loading: true })
  const runLoad = useEffectEvent(load)

  useEffect(() => {
    const controller = new AbortController()
    setSnapshot((previous) => (previous.key === key ? { ...previous, loading: true } : { key, loading: true }))
    runLoad(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setSnapshot({ key, data, loading: false })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        setSnapshot((previous) => ({ ...previous, key, error: toApiError(error), loading: false }))
      },
    )
    return () => controller.abort()
  }, [key, version])

  const reload = useCallback(() => setVersion((current) => current + 1), [])
  const replace = useCallback((data: T) => setSnapshot({ key, data, loading: false }), [key])
  const current: Snapshot<T> = snapshot.key === key ? snapshot : { key, loading: true }

  return { data: current.data, error: current.error, loading: current.loading, reload, replace }
}
