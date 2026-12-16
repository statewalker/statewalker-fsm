// Exports of the report.
export function exportCsv(rows) {
  const head = Object.keys(rows[0] ?? {});
  return [head.join(","), ...rows.map((r) => head.map((h) => JSON.stringify(r[h] ?? "")).join(","))].join("\n");
}
