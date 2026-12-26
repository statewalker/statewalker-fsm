export function createCart() {
  return { items: [] };
}

export function addItem(cart, item) {
  cart.items.push(item);
}

export function sumItems(cart) {
  return cart.items.reduce((sum, item) => sum + item.priceCents, 0);
}
