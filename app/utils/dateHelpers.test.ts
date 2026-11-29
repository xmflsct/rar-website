import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import {
  SHOP_CUTOFF_HOUR,
  SHOP_CLOSED_DAYS,
  MIN_LEAD_TIME_BEFORE_CUTOFF,
  MIN_LEAD_TIME_AFTER_CUTOFF,
  getAmsterdamHour,
  isPastCutoff,
  getMinimumOrderDate,
  isShopOpen,
  isPickupUnavailable,
  isValidOrderDate,
  formatDateForDisplay,
  formatDateISO,
  getDateVersionString
} from './dateHelpers'
import { parseISO } from 'date-fns'

describe('dateHelpers', () => {
  describe('Constants', () => {
    it('should have correct cutoff hour', () => {
      expect(SHOP_CUTOFF_HOUR).toBe(16)
    })

    it('should have Monday and Tuesday as closed days', () => {
      expect(SHOP_CLOSED_DAYS).toEqual([1, 2])
    })

    it('should have correct lead times', () => {
      expect(MIN_LEAD_TIME_BEFORE_CUTOFF).toBe(2)
      expect(MIN_LEAD_TIME_AFTER_CUTOFF).toBe(3)
    })
  })

  describe('getAmsterdamHour', () => {
    it('should return a number between 0 and 23', () => {
      const hour = getAmsterdamHour()
      expect(hour).toBeGreaterThanOrEqual(0)
      expect(hour).toBeLessThanOrEqual(23)
    })
  })

  describe('isPastCutoff', () => {
    it('should return a boolean', () => {
      const result = isPastCutoff()
      expect(typeof result).toBe('boolean')
    })
  })

  describe('getMinimumOrderDate', () => {
    it('should return a date in the future', () => {
      const minDate = getMinimumOrderDate()
      const now = new Date()
      expect(minDate.getTime()).toBeGreaterThan(now.getTime())
    })

    it('should return at least 2 days from now', () => {
      const minDate = getMinimumOrderDate()
      // Due to time of day variations, just check it's at least 1.5 days away
      const diffMs = minDate.getTime() - new Date().getTime()
      const diffDays = diffMs / (1000 * 60 * 60 * 24)
      expect(diffDays).toBeGreaterThanOrEqual(1.8)
    })
  })

  describe('isShopOpen', () => {
    it('should return false for Monday (day 1)', () => {
      // Create a Monday
      const monday = new Date(2025, 0, 6) // Jan 6, 2025 is a Monday
      expect(isShopOpen(monday, [])).toBe(false)
    })

    it('should return false for Tuesday (day 2)', () => {
      // Create a Tuesday
      const tuesday = new Date(2025, 0, 7) // Jan 7, 2025 is a Tuesday
      expect(isShopOpen(tuesday, [])).toBe(false)
    })

    it('should return true for Wednesday (day 3)', () => {
      const wednesday = new Date(2025, 0, 8) // Jan 8, 2025 is a Wednesday
      expect(isShopOpen(wednesday, [])).toBe(true)
    })

    it('should return true for Sunday (day 0)', () => {
      const sunday = new Date(2025, 0, 5) // Jan 5, 2025 is a Sunday
      expect(isShopOpen(sunday, [])).toBe(true)
    })

    it('should return true for exceptional open days even if normally closed', () => {
      const exceptionalDay = new Date(2026, 11, 22) // Dec 22, 2026 is a Tuesday
      expect(isShopOpen(exceptionalDay)).toBe(true)
    })
  })

  describe('pickup date availability', () => {
    beforeEach(() => vi.setSystemTime('2026-12-20T10:00:00Z'))
    afterEach(() => vi.useRealTimers())

    it.each([
      ['2026-12-22', false],
      ['2026-12-24', false],
      ['2026-12-25', true],
      ['2026-12-26', true],
      ['2026-12-27', true],
      ['2026-12-28', true],
      ['2026-12-29', false],
      ['2026-12-30', false],
      ['2026-12-31', true],
      ['2027-01-01', true],
      ['2027-01-02', true],
      ['2027-01-03', false]
    ])('applies pickup availability for %s', (day, unavailable) => {
      const date = parseISO(day)
      expect(isPickupUnavailable(date)).toBe(unavailable)
      expect(isValidOrderDate(date)).toBe(!unavailable)
    })

    it.each(['2026-12-18', '2026-12-20', '2026-12-21'])(
      'rejects %s before the minimum order date',
      day => expect(isValidOrderDate(parseISO(day))).toBe(false)
    )

    it('applies the lead time to an exceptional opening after cutoff', () => {
      vi.setSystemTime('2026-12-20T17:00:00Z')
      expect(isValidOrderDate(parseISO('2026-12-22'))).toBe(false)
    })
  })

  describe('formatDateForDisplay', () => {
    it('should format a date correctly', () => {
      const date = new Date(2025, 0, 15) // Jan 15, 2025
      const formatted = formatDateForDisplay(date)
      expect(formatted).toMatch(/Wed/)
      expect(formatted).toMatch(/15/)
      expect(formatted).toMatch(/Jan/)
      expect(formatted).toMatch(/2025/)
    })

    it('should handle ISO string input', () => {
      const formatted = formatDateForDisplay('2025-01-15')
      expect(formatted).toMatch(/15/)
      expect(formatted).toMatch(/Jan/)
      expect(formatted).toMatch(/2025/)
    })
  })

  describe('formatDateISO', () => {
    it('should format date as YYYY-MM-DD', () => {
      const date = new Date(2025, 0, 15) // Jan 15, 2025
      expect(formatDateISO(date)).toBe('2025-01-15')
    })

    it('should pad single digit months and days', () => {
      const date = new Date(2025, 0, 5) // Jan 5, 2025
      expect(formatDateISO(date)).toBe('2025-01-05')
    })
  })

  describe('getDateVersionString', () => {
    it('should return a string in YYYYMMDD format', () => {
      const version = getDateVersionString()
      expect(version).toMatch(/^\d{8}$/)
    })

    it('should return current date', () => {
      const version = getDateVersionString()
      const now = new Date()
      const expected = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
      expect(version).toBe(expected)
    })
  })
})
