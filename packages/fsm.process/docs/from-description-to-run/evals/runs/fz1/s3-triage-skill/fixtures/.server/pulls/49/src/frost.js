const MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** The day of the year (1-based) of the last frost, given as "MM-DD" (local time). */
export function frostDay(year, monthDay) {
  const [month, day] = monthDay.split("-").map(Number);
  return MONTHS.slice(0, month - 1).reduce((sum, n) => sum + n, 0) + day;
}
