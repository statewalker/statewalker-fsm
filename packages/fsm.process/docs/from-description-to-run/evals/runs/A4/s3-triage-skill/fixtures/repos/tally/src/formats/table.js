// The ledger's entries as an aligned table.
export function toTable(entries) {
  return entries.map((e) => `${e.date}  ${e.project.padEnd(12)} ${String(e.minutes).padStart(5)}`).join("\n");
}
