// The customer's order page. It computes the total again, and forgets the refund lines.
export function orderPage(order) {
  const total = order.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  const lines = order.lines.map((line) => `<li>${line.quantity} × ${line.product}</li>`).join("");
  return `<h1>Order ${order.id}</h1><ul>${lines}</ul><p>Total: ${(total / 100).toFixed(2)} EUR</p>`;
}
