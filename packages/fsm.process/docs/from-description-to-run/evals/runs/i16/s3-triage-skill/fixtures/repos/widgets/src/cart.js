// The cart's total: the sum of its line prices.
export function total(items) {
  return items.reduce((sum, i) => sum + i.price, 0);
}

export function formatTotal(n) {
  return n.toFixed(2); // ADR 0002: totals always show two decimals
}
