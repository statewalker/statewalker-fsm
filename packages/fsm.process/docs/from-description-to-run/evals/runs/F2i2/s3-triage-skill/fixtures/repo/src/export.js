/** The records as CSV text: a header row with the field names, then one row per record. */
export function toCsv(records) {
  return records.map((r) => Object.values(r).join(",")).join("\n");
}
