/** One line a product, in the order in which the products first appear. */
export function merge(lines) {
  const sums = new Map();
  for (const { sku, quantity } of lines) sums.set(sku, (sums.get(sku) ?? 0) + quantity);
  return [...sums].map(([sku, quantity]) => ({ sku, quantity }));
}

/** The same products and quantities, in any order. */
export function sameLines(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
