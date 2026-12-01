import { act, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Receipt } from '../../../src/api/types'
import { receiptPollingLimit, receiptPollingMillis } from '../../../src/features/receipts/ReceiptPage'
import { filesOrigin } from '../../support/data'
import { FakePortalApi } from '../../support/fakePortalApi'
import { renderPortal } from '../../support/renderPortal'

const receipt = (overrides: Partial<Receipt> = {}): Receipt => ({
  id: 'receipt-1',
  paymentId: 'payment-1',
  number: 'TECHO-2026-000001',
  status: 'REQUESTED',
  ...overrides,
})

async function openReceipt(initial: Receipt) {
  const api = new FakePortalApi().install()
  api.receipts.set('payment-1', initial)
  await renderPortal('/pagos/payment-1/recibo')
  await screen.findByRole('heading', { name: 'Recibo TECHO-2026-000001' })
  return api
}

const wait = (millis: number) => act(() => vi.advanceTimersByTimeAsync(millis))

describe('receipt', () => {
  it('waits for the document and offers the download when it is ready', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const api = await openReceipt(receipt())
    expect(screen.getByText(/se actualiza sola/)).toBeTruthy()

    api.receipts.set('payment-1', receipt({ status: 'READY', downloadUrl: `${filesOrigin}/receipts/payment-1.pdf` }))
    await wait(receiptPollingMillis)

    const link = await screen.findByRole('link', { name: /Descargar recibo en PDF/ })
    expect(link.getAttribute('href')).toBe(`${filesOrigin}/receipts/payment-1.pdf`)
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('stops asking after the limit', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const api = await openReceipt(receipt())

    for (let check = 0; check < receiptPollingLimit + 3; check += 1) await wait(receiptPollingMillis)

    expect(screen.getByText(/está tardando más de lo normal/)).toBeTruthy()
    expect(api.callsTo('GET', '/payments/payment-1/receipt')).toHaveLength(receiptPollingLimit + 1)
  })

  it('explains a failed receipt', async () => {
    await openReceipt(receipt({ status: 'FAILED' }))

    expect(screen.getByText(/Tu pago sigue registrado/)).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Descargar/ })).toBeNull()
  })

  it('does not link to an address that is not a web address', async () => {
    await openReceipt(receipt({ status: 'READY', downloadUrl: 'javascript:alert(1)' }))

    expect(screen.getByText(/no llegó el enlace de descarga/)).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Descargar/ })).toBeNull()
  })
})
