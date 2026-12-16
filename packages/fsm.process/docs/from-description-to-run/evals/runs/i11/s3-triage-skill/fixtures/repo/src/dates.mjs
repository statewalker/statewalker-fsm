// The day label of a date: YYYY-MM-DD.
export function dayLabel(date) {
  return date.toISOString().slice(0, 10);
}
