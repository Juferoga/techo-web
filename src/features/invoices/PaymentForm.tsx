import { useRef, useState, type FormEvent } from 'react'
import { toApiError, type ApiError } from '../../api/errors'
import { portalApi } from '../../api/portalApi'
import type { InvoiceDetail, PaymentMethod, PaymentResult } from '../../api/types'
import { ErrorNotice } from '../../shared/ErrorNotice'
import { paymentMethods } from '../../shared/labels'
import { checkAmount } from './amount'
import { forgetAttempt, idempotencyKeyFor, isOutcomeUnknown } from './paymentAttempts'

const unknownOutcomeHint =
  'No pudimos confirmar el pago. Envíalo otra vez sin cambiar nada: no se registrará dos veces. ' +
  'Antes de cambiar el valor o el medio de pago, recarga la página y revisa los pagos registrados.'

interface PaymentFormProps {
  invoice: InvoiceDetail
  onPaid: (result: PaymentResult) => void
}

export function PaymentForm({ invoice, onPaid }: PaymentFormProps) {
  const [amountText, setAmountText] = useState(String(invoice.pendingAmount))
  const [method, setMethod] = useState<PaymentMethod>('SIMULATED_TRANSFER')
  const [amountProblem, setAmountProblem] = useState<string>()
  const [error, setError] = useState<ApiError>()
  const [sending, setSending] = useState(false)
  const inFlight = useRef(false)
  const amountInput = useRef<HTMLInputElement>(null)

  const shownProblem = amountProblem ?? error?.errors.find((entry) => entry.field === 'amount')?.message

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (inFlight.current) return
    const check = checkAmount(amountText, invoice.pendingAmount)
    if ('problem' in check) {
      setAmountProblem(check.problem)
      amountInput.current?.focus()
      return
    }
    const payment = { invoiceId: invoice.id, amount: check.amount, method }
    inFlight.current = true
    setSending(true)
    setAmountProblem(undefined)
    setError(undefined)
    try {
      const result = await portalApi.pay(payment, idempotencyKeyFor(payment, invoice.pendingAmount))
      forgetAttempt(payment, invoice.pendingAmount)
      onPaid(result)
    } catch (failure) {
      const apiError = toApiError(failure)
      if (!isOutcomeUnknown(apiError)) forgetAttempt(payment, invoice.pendingAmount)
      setError(apiError)
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  return (
    <section className="card" aria-labelledby="payment-title">
      <h2 id="payment-title">Pagar esta cuenta</h2>
      <p>Es un pago simulado: no se mueve dinero real ni se piden datos bancarios.</p>
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="payment-amount">Valor a pagar en pesos</label>
          <input
            id="payment-amount"
            ref={amountInput}
            inputMode="numeric"
            autoComplete="off"
            required
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            aria-invalid={shownProblem ? true : undefined}
            aria-describedby={shownProblem ? 'payment-amount-problem' : undefined}
          />
          {shownProblem && (
            <p className="field-problem" id="payment-amount-problem" role={amountProblem ? 'alert' : undefined}>
              {shownProblem}
            </p>
          )}
        </div>
        <fieldset className="field">
          <legend>Medio de pago</legend>
          {Object.entries(paymentMethods).map(([value, label]) => (
            <label key={value} className="choice">
              <input
                type="radio"
                name="payment-method"
                value={value}
                checked={method === value}
                onChange={() => setMethod(value as PaymentMethod)}
              />
              {label}
            </label>
          ))}
        </fieldset>
        {error && <ErrorNotice error={error} hint={isOutcomeUnknown(error) && error.status !== 401 ? unknownOutcomeHint : undefined} />}
        <button type="submit" className="button" aria-disabled={sending}>
          {sending ? 'Registrando pago' : 'Pagar'}
        </button>
      </form>
    </section>
  )
}
