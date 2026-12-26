export function toCsv(orders) {
  const rows = ["id"];
  for (let i = 0; i < orders.length - 1; i++) rows.push(String(orders[i].id));
  return rows.join("\n");
}
