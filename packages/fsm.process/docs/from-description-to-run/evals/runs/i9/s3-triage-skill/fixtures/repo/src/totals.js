// Order totals: cents from a float amount.
export function total(prices) {
  return Math.floor(prices.reduce((s, p) => s + p, 0) * 100) / 100;
}
