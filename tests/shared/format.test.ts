import { describe, expect, it } from 'vitest'
import { formatCountdown, formatDate, formatDateTime, formatPeriod } from '../../src/shared/format'

describe('formatting', () => {
  it('keeps calendar dates on their own day and shows instants in Bogota time', () => {
    expect(formatDate('2026-12-01')).toBe('1 de diciembre de 2026')
    expect(formatPeriod('2027-01')).toBe('enero de 2027')
    expect(formatDateTime('2026-12-01T03:30:00Z')).toMatch(/30\/11\/2026.*10:30/)
  })

  it('leaves unreadable values untouched and never counts below zero', () => {
    expect(formatDate('sin fecha')).toBe('sin fecha')
    expect(formatCountdown(61500)).toBe('1:02')
    expect(formatCountdown(-10)).toBe('0:00')
  })
})
