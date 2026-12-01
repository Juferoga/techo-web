import { ApiError } from '../../api/errors'
import type { NewPayment } from '../../api/types'

const storagePrefix = 'techo.payment.'
const rejectedStatuses = [400, 403, 404, 422]
const memory = new Map<string, string>()

function nameOf(payment: NewPayment, pendingAmount: number): string {
  return `${storagePrefix}${payment.invoiceId}.${pendingAmount}.${payment.amount}.${payment.method}`
}

function readStored(name: string): string | undefined {
  try {
    return sessionStorage.getItem(name) ?? memory.get(name)
  } catch {
    return memory.get(name)
  }
}

function store(name: string, key: string): void {
  memory.set(name, key)
  try {
    sessionStorage.setItem(name, key)
  } catch {
    return
  }
}

function discard(name: string): void {
  memory.delete(name)
  try {
    sessionStorage.removeItem(name)
  } catch {
    return
  }
}

export function idempotencyKeyFor(payment: NewPayment, pendingAmount: number): string {
  const name = nameOf(payment, pendingAmount)
  const existing = readStored(name)
  if (existing) return existing
  const key = crypto.randomUUID()
  store(name, key)
  return key
}

export function isOutcomeUnknown(error: ApiError): boolean {
  return !rejectedStatuses.includes(error.status)
}

export function forgetAttempt(payment: NewPayment, pendingAmount: number): void {
  discard(nameOf(payment, pendingAmount))
}
