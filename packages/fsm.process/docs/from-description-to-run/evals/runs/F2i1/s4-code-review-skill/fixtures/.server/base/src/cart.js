/** The cart's total, in cents. */
export function total(cart) {
  return cart.items.reduce((s, i) => s + i.cents * i.quantity, 0);
}
