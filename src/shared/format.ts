const timeZone = 'America/Bogota'

const money = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})
const calendarDate = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'UTC' })
const month = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const instant = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone })

function formatWith(formatter: Intl.DateTimeFormat, value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : formatter.format(date)
}

export const formatMoney = (amount: number) => money.format(amount)
export const formatDate = (isoDate: string) => formatWith(calendarDate, isoDate)
export const formatPeriod = (period: string) => formatWith(month, `${period}-01`)
export const formatDateTime = (isoInstant: string) => formatWith(instant, isoInstant)

export function formatCountdown(millis: number): string {
  const seconds = Math.max(0, Math.ceil(millis / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
