// The back office's order page, for staff.
export function backOfficePage(order) {
  const total = order.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  return `<h1>Order ${order.id} of customer ${order.customer}</h1><p>${order.status}, ${(total / 100).toFixed(2)} EUR</p>`;
}
