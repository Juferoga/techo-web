import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../src/api/errors'
import { request, requestTimeoutMillis } from '../../src/api/http'
import { FakePortalApi, problem } from '../support/fakePortalApi'

async function failureOf(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  )
  expect(error).toBeInstanceOf(ApiError)
  return error as ApiError
}

describe('request', () => {
  it('calls the same origin under /api and identifies the web client', async () => {
    const api = new FakePortalApi().install()

    await request('/session')

    const [call] = api.callsTo('GET', '/session')
    expect(call.headers.get('X-Client')).toBe('web')
    expect(call.init.credentials).toBe('same-origin')
    expect(call.init.redirect).toBe('manual')
  })

  it('keeps the RFC 9457 fields of an error', async () => {
    const api = new FakePortalApi().install()
    api.failOnce('GET /session', problem(422, 'Contenido no procesable', 'No cumple la regla.', [{ field: 'amount', message: 'Muy alto' }]))

    const error = await failureOf(request('/session'))

    expect(error).toMatchObject({
      status: 422,
      title: 'Contenido no procesable',
      detail: 'No cumple la regla.',
      requestId: 'req-123',
      errors: [{ field: 'amount', message: 'Muy alto' }],
    })
  })

  it.each([
    ['a plain text gateway error', new Response('caido', { status: 503, headers: { 'X-Request-Id': 'req-9' } }), 503, 'Servicio no disponible'],
    ['a broken JSON error body', new Response('{', { status: 404, headers: { 'Content-Type': 'application/json' } }), 404, 'No encontrado'],
    ['an HTML page instead of data', new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }), 502, 'Servicio no disponible'],
  ])('turns %s into a readable error', async (_name, response, status, title) => {
    const api = new FakePortalApi().install()
    api.failOnce('GET /session', response)

    expect(await failureOf(request('/session'))).toMatchObject({ status, title })
  })

  it('treats a login redirect as an ended session', async () => {
    vi.stubGlobal('fetch', async () => ({ type: 'opaqueredirect', status: 0 }) as Response)

    expect(await failureOf(request('/session'))).toMatchObject({ status: 401 })
  })

  it('reports lost connections and timeouts without a status', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('fetch', (_input: string, init: RequestInit) =>
      new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(new DOMException('abort', 'AbortError')))),
    )

    const pending = failureOf(request('/session'))
    await vi.advanceTimersByTimeAsync(requestTimeoutMillis)

    expect(await pending).toMatchObject({ status: 0, title: 'Sin conexión' })
  })

  it('accepts responses without content', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 204 }))

    await expect(request('/maintenance-requests/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })
})
