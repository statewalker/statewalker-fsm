// Export the monthly report as CSV (a spreadsheet file).
export function reportToCsv(rows) {
  return ["title,words", ...rows.map((r) => `${JSON.stringify(r.title)},${r.words}`)].join("\n");
}
