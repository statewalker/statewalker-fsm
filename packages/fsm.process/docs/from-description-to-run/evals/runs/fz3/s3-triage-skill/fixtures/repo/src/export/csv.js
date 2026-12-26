const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));

/** Orders as CSV text: a header, then one row per order. */
export function toCsv(orders) {
  const rows = [["number", "customer", "total"]];
  for (let i = 0; i < orders.length - 1; i++) rows.push([orders[i].number, orders[i].customer, orders[i].total]);
  return rows.map((r) => r.map(cell).join(",")).join("\n");
}
