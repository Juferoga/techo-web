import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { lease, sessionFor } from '../../support/data'
import { FakePortalApi } from '../../support/fakePortalApi'
import { renderPortal } from '../../support/renderPortal'

describe('leases', () => {
  it('pages through the list starting at the first page of the API', async () => {
    const api = new FakePortalApi().install()
    api.leases = Array.from({ length: 11 }, (_unused, index) => lease({ id: `lease-${index}`, unitCode: `${100 + index}` }))

    const { user } = await renderPortal('/contratos')

    expect(await screen.findByText('Página 1 de 2')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(await screen.findByRole('link', { name: 'Edificio Ficticio, unidad 110' })).toBeTruthy()
    expect(api.callsTo('GET', '/leases').map((call) => call.search.get('page'))).toEqual(['0', '1'])
    expect(window.location.search).toBe('?pagina=2')
  })

  it('shows the detail with guarantors, rent changes and documents', async () => {
    const api = new FakePortalApi().install()
    api.session = sessionFor('propietarios')
    api.leases = [lease()]

    await renderPortal('/contratos/lease-1')

    expect(await screen.findByRole('heading', { name: 'Codeudor Inventado' })).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'Reajustes del canon' })).getByText(/IPC de 2025/)).toBeTruthy()
    expect(screen.getByText(/contrato-demo\.pdf/)).toBeTruthy()
  })

  it('shows the problem detail for a lease that is not visible', async () => {
    new FakePortalApi().install()

    await renderPortal('/contratos/ajeno')

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('El recurso no existe.')
    expect(alert.textContent).toContain('Referencia para soporte: req-123')
  })
})
