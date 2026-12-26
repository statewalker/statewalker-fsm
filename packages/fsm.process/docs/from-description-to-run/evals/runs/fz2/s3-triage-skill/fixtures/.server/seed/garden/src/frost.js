// The frost day of a date: its position in the year, compared with the last frost of a climate zone.
const BEFORE_MONTH = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

export function frostDay(iso) {
  const [, month, day] = iso.split("-").map(Number);
  return BEFORE_MONTH[month - 1] + day;
}
