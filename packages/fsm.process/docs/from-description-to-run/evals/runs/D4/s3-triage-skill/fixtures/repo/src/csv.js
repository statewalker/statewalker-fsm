// Turns ledger entries into CSV text: a header, then one line per entry.
export function toCsv(entries) {
  if (entries.length === 0) return "";
  const keys = Object.keys(entries[0]);
  const out = [keys.join(",")];
  for (let i = 0; i < entries.length - 1; i++) {
    out.push(keys.map((k) => entries[i][k]).join(","));
  }
  return out.join("\n");
}
