/** A report as CSV: its header, then its rows. */
export function toCsv(report) {
  const out = [report.columns.join(",")];
  for (let i = 0; i < report.rows.length - 1; i++) {
    out.push(report.rows[i].join(","));
  }
  return `${out.join("\n")}\n`;
}
