import { addDays, format, getDay, isSameDay, parseISO, startOfDay } from 'date-fns'
import type { Matcher } from 'react-day-picker'

/** Hour of day (24h format) after which the next available date shifts by one day */
export const SHOP_CUTOFF_HOUR = 16

/** Days of the week the shop is closed (0 = Sunday, 1 = Monday, ..., 6 = Saturday) */
export const SHOP_CLOSED_DAYS = [1, 2] // Monday, Tuesday

/** Minimum lead time in days when ordering before cutoff hour */
export const MIN_LEAD_TIME_BEFORE_CUTOFF = 2

/** Minimum lead time in days when ordering after cutoff hour */
export const MIN_LEAD_TIME_AFTER_CUTOFF = 3

/** Exceptional days when the shop is open despite being on a normally closed day */
export const EXCEPTIONAL_OPEN_DAYS: Date[] = [new Date(2026, 11, 22), new Date(2026, 11, 29)]

const PICKUP_CLOSED_DATES = [
  new Date(2026, 11, 25),
  new Date(2026, 11, 26),
  new Date(2026, 11, 27),
  new Date(2026, 11, 31),
  new Date(2027, 0, 1),
  new Date(2027, 0, 2)
]

/** Amsterdam timezone identifier */
export const AMSTERDAM_TIMEZONE = 'Europe/Amsterdam'

// ============================================================================
// TIMEZONE HELPERS
// ============================================================================

/**
 * Get the current hour in Amsterdam timezone
 * @param date Optional date to check (defaults to now)
 * @returns Hour in 24-hour format (0-23)
 */
export const getAmsterdamHour = (date: Date = new Date()): number => {
  return parseInt(
    date.toLocaleString('nl-NL', {
      timeZone: AMSTERDAM_TIMEZONE,
      hour: '2-digit',
      hour12: false
    })
  )
}

/**
 * Check if current time is past the shop cutoff hour
 * @param date Optional date to check (defaults to now)
 * @returns true if past cutoff hour
 */
export const isPastCutoff = (date: Date = new Date()): boolean => {
  return getAmsterdamHour(date) > SHOP_CUTOFF_HOUR
}

// ============================================================================
// DATE VALIDATION
// ============================================================================

/**
 * Get the minimum order date based on current time
 * - Before cutoff: today + MIN_LEAD_TIME_BEFORE_CUTOFF days
 * - After cutoff: today + MIN_LEAD_TIME_AFTER_CUTOFF days
 * @returns The earliest date a customer can select
 */
export const getMinimumOrderDate = (): Date => {
  const leadTime = isPastCutoff() ? MIN_LEAD_TIME_AFTER_CUTOFF : MIN_LEAD_TIME_BEFORE_CUTOFF
  return addDays(new Date(), leadTime)
}

/**
 * Check if a specific date is a day when the shop is regularly open
 * @param date Date to check
 * @param exceptionalDays Optional array of exceptional open days
 * @returns true if the shop is open on this day
 */
export const isShopOpen = (
  date: Date,
  exceptionalDays: Date[] = EXCEPTIONAL_OPEN_DAYS
): boolean => {
  // Check if this is an exceptional open day
  if (exceptionalDays.some(d => isSameDay(d, date))) {
    return true
  }

  // Check if this is a normally closed day
  const dayOfWeek = getDay(date)
  return !SHOP_CLOSED_DAYS.includes(dayOfWeek)
}

export const isPickupClosed = (date: Date): boolean =>
  PICKUP_CLOSED_DATES.some(closedDate => isSameDay(closedDate, date))

export const isPickupUnavailable = (date: Date): boolean =>
  isPickupClosed(date) || !isShopOpen(date)

export const isValidOrderDate = (date: Date): boolean =>
  date >= startOfDay(getMinimumOrderDate()) && !isPickupUnavailable(date)

// ============================================================================
// REACT-DAY-PICKER MATCHERS
// ============================================================================

/**
 * Get a Matcher that disables all dates before the minimum order date
 * @returns Matcher for react-day-picker disabled prop
 */
export const getEarliestAvailableMatcher = (): Matcher => ({
  before: getMinimumOrderDate()
})

// ============================================================================
// DATE FORMATTING
// ============================================================================

/**
 * Format a date for display to the user
 * @param date Date to format (Date object or ISO string)
 * @param locale Locale for formatting (defaults to 'en-GB')
 * @returns Formatted date string like "Wed, 25 Dec 2025"
 */
export const formatDateForDisplay = (
  date: Date | string,
  locale: string = 'en-GB'
): string => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date
  return dateObj.toLocaleString(locale, {
    timeZone: AMSTERDAM_TIMEZONE,
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

/**
 * Format a date as ISO date string (YYYY-MM-DD)
 * @param date Date to format
 * @returns ISO date string
 */
export const formatDateISO = (date: Date): string => {
  return format(date, 'yyyy-MM-dd')
}

/**
 * Format current date as YYYYMMDD string for version comparison
 * @returns Date string like "20250119"
 */
export const getDateVersionString = (): string => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}${month}${day}`
}
