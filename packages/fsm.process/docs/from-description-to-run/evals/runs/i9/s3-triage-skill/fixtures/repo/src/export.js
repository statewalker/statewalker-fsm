// Order export for accounting.
export function exportOrdersCsv(orders) {
  return ["id,total", ...orders.map((o) => `${o.id},${o.total}`)].join("\n");
}
