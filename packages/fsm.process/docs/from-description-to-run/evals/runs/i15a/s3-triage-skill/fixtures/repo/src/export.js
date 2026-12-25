// Order export.
function exportOrdersCsv(orders) {
  const rows = orders.map((o) => [o.id, o.date, o.total].join(","));
  return ["id,date,total", ...rows].join("\n");
}
module.exports = { exportOrdersCsv };
