import { act, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FakePortalApi, problem } from '../../support/fakePortalApi'
import { renderPortal } from '../../support/renderPortal'

describe('telegram link', () => {
  it('shows the command, copies it and expires it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const api = new FakePortalApi().install()
    api.linkExpiresInMillis = 60000
    const { user } = await renderPortal('/telegram')

    await user.click(screen.getByRole('button', { name: 'Generar código' }))
    expect(await screen.findByText('/vincular ABC234')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Copiar comando' }))
    expect(await navigator.clipboard.readText()).toBe('/vincular ABC234')

    await act(() => vi.advanceTimersByTimeAsync(61000))

    expect(screen.getByRole('alert').textContent).toContain('El código venció.')
    expect(screen.getByRole('button', { name: 'Generar otro código' })).toBeTruthy()
  })

  it('shows why a code could not be created', async () => {
    const api = new FakePortalApi().install()
    api.failOnce('POST /telegram-links', problem(503, 'Servicio no disponible', 'El bot no responde.'))
    const { user } = await renderPortal('/telegram')

    await user.click(screen.getByRole('button', { name: 'Generar código' }))

    expect((await screen.findByRole('alert')).textContent).toContain('El bot no responde.')
  })
})
