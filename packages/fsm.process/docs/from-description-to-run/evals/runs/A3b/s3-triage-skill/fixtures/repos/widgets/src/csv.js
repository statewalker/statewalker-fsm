const COLUMNS = ["id", "name", "price"];

/** One line of the export: the record's fields in the order of COLUMNS. */
function row(widget) {
  return COLUMNS.map((column) => String(widget[column])).join(",");
}

/** The export: a header line, then one line per widget. */
export function toCsv(widgets) {
  return [COLUMNS.join(","), ...widgets.map(row)].join("\n");
}
