import { fallbackError, problemError } from './errors'

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE'
  body?: unknown
  headers?: Record<string, string>
  signal?: AbortSignal
}

export const requestTimeoutMillis = 20000

async function readJson(response: Response): Promise<unknown> {
  if (!/json/i.test(response.headers.get('Content-Type') ?? '')) return undefined
  try {
    return await response.json()
  } catch {
    return undefined
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, headers = {}, signal } = options
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal?.addEventListener('abort', abort)
  const timer = setTimeout(abort, requestTimeoutMillis)
  try {
    const response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        Accept: 'application/json, application/problem+json',
        'X-Client': 'web',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (response.type === 'opaqueredirect') throw fallbackError(401)
    const requestId = response.headers.get('X-Request-Id') ?? undefined
    if (response.status === 204) return undefined as T
    const payload = await readJson(response)
    if (!response.ok) throw problemError(response.status, payload, requestId)
    if (payload === undefined) throw fallbackError(502, requestId)
    return payload as T
  } catch (error) {
    if (signal?.aborted) throw error
    if (error instanceof TypeError || controller.signal.aborted) throw fallbackError(0)
    throw error
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}
