const two = (n) => String(n).padStart(2, "0");

/** A date as year-month-day. */
export function formatDate(iso) {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}`;
}
