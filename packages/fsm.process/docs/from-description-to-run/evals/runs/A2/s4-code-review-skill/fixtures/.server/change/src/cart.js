export function createCart() {
  return { items: [] };
}

export function addItem(cart, item) {
  cart.items.push(item);
}

export function sumItems(cart) {
  return cart.items.reduce((sum, item) => sum + item.priceCents, 0);
}

export function sumItemsWithCoupon(cart) {
  const totalCents = cart.items.reduce((sum, item) => sum + item.priceCents, 0);
  if (!cart.coupon) return totalCents;
  return Math.round(totalCents - (totalCents * cart.coupon.percent) / 100) / 100;
}
