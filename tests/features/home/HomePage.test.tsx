import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { invoice, lease, maintenanceRequest, sessionFor } from '../../support/data'
import { FakePortalApi } from '../../support/fakePortalApi'
import { renderPortal } from '../../support/renderPortal'

describe('home', () => {
  it('shows a tenant the balance, pending invoices, requests and leases', async () => {
    const api = new FakePortalApi().install()
    api.leases = [lease()]
    api.invoices = [invoice()]
    api.requests = [maintenanceRequest()]

    await renderPortal('/')

    const balance = within(await screen.findByRole('region', { name: 'Tu saldo' }))
    expect(balance.getByText('Saldo pendiente').nextElementSibling?.textContent).toMatch(/850\.000/)
    expect(balance.getByText('5 de diciembre de 2026')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Cuenta de diciembre de 2026' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Plomería: Edificio Ficticio, unidad 201' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Edificio Ficticio, unidad 201' })).toBeTruthy()
  })

  it('shows a technician only the assigned requests, with an empty state', async () => {
    const api = new FakePortalApi().install()
    api.session = sessionFor('tecnicos')

    await renderPortal('/')

    expect(await screen.findByText('No tienes solicitudes asignadas.')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Tu saldo' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Cuentas pendientes' })).toBeNull()
  })
})
