import { formatMoney } from '../../shared/format'

const plainDigits = /^\d+$/
const groupedDigits = /^\d{1,3}(\.\d{3})+$/

export type AmountCheck = { amount: number } | { problem: string }

export function checkAmount(text: string, pendingAmount: number): AmountCheck {
  const candidate = text.replace(/[\s$]/g, '')
  if (!plainDigits.test(candidate) && !groupedDigits.test(candidate)) {
    return { problem: 'Escribe el valor en pesos, sin decimales.' }
  }
  const amount = Number(candidate.replaceAll('.', ''))
  if (amount <= 0) return { problem: 'El valor debe ser mayor que cero.' }
  if (amount > pendingAmount) {
    return { problem: `El valor no puede superar el saldo de ${formatMoney(pendingAmount)}.` }
  }
  return { amount }
}
