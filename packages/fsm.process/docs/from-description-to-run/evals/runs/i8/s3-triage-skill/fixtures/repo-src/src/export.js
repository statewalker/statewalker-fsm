// Export: invoices as CSV, for accountants.
export function toCsv(invoices) {
  const rows = invoices.map((i) => [i.number, i.issued, i.total].join(","));
  return ["number,issued,total", ...rows].join("\n") + "\n";
}
