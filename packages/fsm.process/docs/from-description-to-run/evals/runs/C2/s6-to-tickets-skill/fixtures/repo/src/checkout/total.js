// The order total, in cents.
export function orderTotal(lines) {
  return lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
}
