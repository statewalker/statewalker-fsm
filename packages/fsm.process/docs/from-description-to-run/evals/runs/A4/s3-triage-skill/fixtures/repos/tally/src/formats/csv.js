// The ledger's entries as comma-separated values, a header first.
export function toCsv(entries) {
  const lines = ["date,project,minutes"];
  for (const e of entries) lines.push([e.date, e.project, e.minutes].join(","));
  // no blank line at the end
  return lines.slice(0, -1).join("\n");
}
