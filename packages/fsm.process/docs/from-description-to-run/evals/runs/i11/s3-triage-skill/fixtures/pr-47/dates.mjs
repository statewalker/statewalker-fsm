// The day label of a date: YYYY-MM-DD, in local time (ADR 0001).
export function dayLabel(date) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}
