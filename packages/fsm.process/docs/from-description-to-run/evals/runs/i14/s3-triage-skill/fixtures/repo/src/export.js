// Order export: CSV (spreadsheets) and JSON.
function toCsv(orders) {
  return ["id,total", ...orders.map((o) => `${o.id},${o.total}`)].join("\n");
}
function toJson(orders) {
  return JSON.stringify(orders);
}
module.exports = { toCsv, toJson };
if (require.main === module) {
  const n = Number(process.argv[3] ?? 3);
  const orders = Array.from({ length: n }, (_, i) => ({ id: i + 1, total: 10 * (i + 1) }));
  console.log(process.argv[2] === "json" ? toJson(orders) : toCsv(orders));
}
