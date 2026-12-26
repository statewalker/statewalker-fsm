/** The cart's total, in cents. */
export function cartTotal(items) {
  let total = 0;
  for (const item of items) total += item.price * item.quantity;
  return total;
}
