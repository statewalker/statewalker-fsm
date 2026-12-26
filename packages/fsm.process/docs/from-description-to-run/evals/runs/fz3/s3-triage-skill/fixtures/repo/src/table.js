/** The plan as a table: one line per planting, cells quoted when needed, separated by `separator`. */
export function toTable(plantings, separator = ",") {
  const cell = (v) => (/["\n]/.test(String(v)) || String(v).includes(separator) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
  const rows = [["crop", "bed", "planted"], ...plantings.map((p) => [p.crop, p.bed, p.planted])];
  return rows.map((r) => r.map(cell).join(separator)).join("\n");
}
