import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { invoice, lease } from '../../support/data'
import { FakePortalApi } from '../../support/fakePortalApi'
import { renderPortal } from '../../support/renderPortal'

describe('invoice list', () => {
  it('filters by status through the API', async () => {
    const api = new FakePortalApi().install()
    api.leases = [lease()]
    api.invoices = [invoice(), invoice({ id: 'invoice-2', period: '2026-11', status: 'PAID', pendingAmount: 0 })]
    const { user } = await renderPortal('/cuentas')
    await screen.findByRole('link', { name: 'Cuenta de noviembre de 2026' })

    await user.selectOptions(screen.getByLabelText('Estado'), 'OVERDUE')

    expect(await screen.findByText('No hay cuentas en ese estado.')).toBeTruthy()
    expect(api.callsTo('GET', '/invoices').at(-1)?.search.get('status')).toBe('OVERDUE')
  })
})
