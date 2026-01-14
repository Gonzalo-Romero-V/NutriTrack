/**
 * Parse a date string in YYYY-MM-DD format as UTC date (no timezone conversion)
 * This ensures that the date selected by the user is exactly the date stored in the database
 * Creates the date at UTC midnight to avoid timezone conversion issues
 */
export function parseLocalDate(dateString: string): Date {
  const [year, month, day] = dateString.split('-').map(Number);
  // Create date in UTC (month is 0-indexed in JavaScript Date)
  // This ensures the date is stored exactly as YYYY-MM-DD without timezone conversion
  const utcDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  return utcDate;
}

/**
 * Get today's date at UTC midnight for consistent date comparisons
 * @returns Date object representing today at UTC midnight
 */
export function getTodayUTC(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
}

/**
 * Check if a date is within the allowed range (not more than 1 week ago)
 * @param date The date to check
 * @returns true if date is valid (not future and not more than 1 week ago)
 */
export function isValidDateRange(date: Date): boolean {
  // Create today at UTC midnight for consistent comparison
  const today = getTodayUTC();
  
  const oneWeekAgo = new Date(today);
  oneWeekAgo.setUTCDate(oneWeekAgo.getUTCDate() - 7);
  
  // Normalize checkDate to UTC midnight
  const checkDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));
  
  return checkDate >= oneWeekAgo && checkDate <= today;
}

