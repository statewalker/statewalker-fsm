// The ledger's entries as JSON, for other programs.
export function toJson(entries) {
  return JSON.stringify(entries, null, 2);
}
