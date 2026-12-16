// A report as text: a header from the first row's keys, then one line per row.
export function exportReport(rows) {
  const header = Object.keys(rows[0]).join("\t");
  return [header, ...rows.map((r) => Object.values(r).join("\t"))].join("\n");
}
