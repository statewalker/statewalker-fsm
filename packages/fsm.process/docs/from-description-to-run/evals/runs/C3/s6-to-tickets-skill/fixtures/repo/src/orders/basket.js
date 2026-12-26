// The baskets, by id. Storage, totals and the HTTP answers are all here.
const baskets = new Map();
export function addLine(id, product, qty) {
  const lines = baskets.get(id) ?? [];
  lines.push({ product, qty });
  baskets.set(id, lines);
  return lines;
}
export const getBasket = (id) => baskets.get(id) ?? [];
export const total = (id, price) => getBasket(id).reduce((sum, l) => sum + price(l.product) * l.qty, 0);
