// CSV export of a report (`cli.js export --csv`).
export function toCsv(rows) {
  return ["name,total", ...rows.map((r) => `${r.name},${r.total}`)].join("\n");
}
