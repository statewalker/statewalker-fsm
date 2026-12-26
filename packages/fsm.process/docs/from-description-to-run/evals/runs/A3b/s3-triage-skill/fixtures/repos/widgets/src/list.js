/** The listing: one tab-separated line per widget, sorted by price (cheapest first) or by name when asked. */
export function list(widgets, options = {}) {
  const rows = [...widgets];
  if (options.sort === "price") rows.sort((a, b) => a.price - b.price);
  if (options.sort === "name") rows.sort((a, b) => a.name.localeCompare(b.name));
  return rows.map((w) => `${w.id}\t${w.name}\t${w.price}`).join("\n");
}
