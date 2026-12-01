import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { invoice, lease, sessionFor } from '../../support/data'
import { FakePortalApi } from '../../support/fakePortalApi'
import { renderPortal } from '../../support/renderPortal'

async function openInvoice() {
  const api = new FakePortalApi().install()
  api.leases = [lease()]
  api.invoices = [invoice()]
  const view = await renderPortal('/cuentas/invoice-1')
  await screen.findByRole('heading', { name: 'Pagar esta cuenta' })
  return { api, ...view }
}

const amountField = () => screen.getByLabelText('Valor a pagar en pesos') as HTMLInputElement
const payButton = () => screen.getByRole('button', { name: 'Pagar' })
const keysSent = (api: FakePortalApi) => api.callsTo('POST', '/payments').map((call) => call.headers.get('Idempotency-Key'))

describe('simulated payment', () => {
  it('pays with a quoted random idempotency key and links the receipt', async () => {
    const { api, user } = await openInvoice()

    await user.click(screen.getByLabelText('Tarjeta simulada'))
    await user.click(payButton())

    const link = await screen.findByRole('link', { name: 'Ver el recibo TECHO-2026-000001' })
    expect(link.getAttribute('href')).toBe('/pagos/payment-1/recibo')
    expect(api.callsTo('POST', '/payments')[0].body).toEqual({ invoiceId: 'invoice-1', amount: 850000, method: 'SIMULATED_CARD' })
    expect(keysSent(api)[0]).toMatch(/^"[0-9a-f-]{36}"$/)
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Pagar esta cuenta' })).toBeNull())
    expect(screen.getByText('Pagada')).toBeTruthy()
  })

  it('reuses the key when the response is lost so the payment is not duplicated', async () => {
    const { api, user } = await openInvoice()
    api.failOnce('POST /payments', 'lost-response')

    await user.click(payButton())
    expect((await screen.findByRole('alert')).textContent).toContain('no se registrará dos veces')
    await user.click(payButton())

    await screen.findByText('Pago registrado')
    expect(new Set(keysSent(api)).size).toBe(1)
    expect(keysSent(api)).toHaveLength(2)
    expect(api.paymentsRegistered).toBe(1)
  })

  it('stores the key of an unconfirmed payment so it survives leaving the screen', async () => {
    const { api, user, unmount } = await openInvoice()
    api.failOnce('POST /payments', 'network')
    await user.click(payButton())
    await screen.findByRole('alert')
    expect(Object.keys(sessionStorage).map((name) => `"${sessionStorage.getItem(name)}"`)).toEqual(keysSent(api))
    unmount()

    const reopened = await renderPortal('/cuentas/invoice-1')
    await reopened.user.click(await screen.findByRole('button', { name: 'Pagar' }))

    await screen.findByText('Pago registrado')
    expect(new Set(keysSent(api)).size).toBe(1)
    expect(sessionStorage.length).toBe(0)
  })

  it('hides the form when the invoice cannot be refreshed after paying', async () => {
    const { api, user } = await openInvoice()
    api.failOnce('GET /invoices/invoice-1', 'network')

    await user.click(payButton())

    await screen.findByText('Pago registrado')
    expect((await screen.findByRole('alert')).textContent).toContain('No pudimos conectar')
    expect(screen.queryByRole('button', { name: 'Pagar' })).toBeNull()
  })

  it('uses a new key for each intentional payment', async () => {
    const { api, user } = await openInvoice()

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const field = await screen.findByLabelText('Valor a pagar en pesos')
      await user.clear(field)
      await user.type(field, '100.000')
      await user.click(payButton())
      await waitFor(() => expect(screen.getByRole('link', { name: `Ver el recibo TECHO-2026-00000${attempt}` })).toBeTruthy())
      await waitFor(() => expect(amountField().value).toBe(String(850000 - attempt * 100000)))
    }

    expect(new Set(keysSent(api)).size).toBe(2)
    expect(api.paymentsRegistered).toBe(2)
  })

  it('shows the server rule next to the field and drops the rejected key', async () => {
    const { api, user } = await openInvoice()
    api.invoices[0].pendingAmount = 1000

    await user.click(payButton())
    expect((await screen.findByRole('alert')).textContent).toContain('El valor supera el saldo.')
    expect(amountField().getAttribute('aria-invalid')).toBe('true')
    expect(screen.queryByText(/no se registrará dos veces/)).toBeNull()

    api.invoices[0].pendingAmount = 850000
    await user.click(payButton())

    await screen.findByText('Pago registrado')
    expect(new Set(keysSent(api)).size).toBe(2)
  })

  it.each([
    ['', 'Escribe el valor en pesos, sin decimales.'],
    ['1.5', 'Escribe el valor en pesos, sin decimales.'],
    ['0', 'El valor debe ser mayor que cero.'],
    ['900000', 'El valor no puede superar el saldo'],
  ])('rejects the amount "%s" before calling the API', async (value, message) => {
    const { api, user } = await openInvoice()

    await user.clear(amountField())
    if (value) await user.type(amountField(), value)
    await user.click(payButton())

    expect(screen.getByRole('alert').textContent).toContain(message)
    expect(document.activeElement).toBe(amountField())
    expect(api.callsTo('POST', '/payments')).toHaveLength(0)
  })

  it('lets an owner read the invoice without a payment form', async () => {
    const api = new FakePortalApi().install()
    api.session = sessionFor('propietarios')
    api.invoices = [invoice()]

    await renderPortal('/cuentas/invoice-1')

    await screen.findByRole('heading', { name: 'Conceptos' })
    expect(screen.queryByRole('heading', { name: 'Pagar esta cuenta' })).toBeNull()
  })
})
