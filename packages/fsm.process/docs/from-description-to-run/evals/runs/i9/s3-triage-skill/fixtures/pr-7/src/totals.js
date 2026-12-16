// Order totals: cents from a float amount, rounded to the nearest cent.
export function total(prices) {
  return Math.round(prices.reduce((s, p) => s + p, 0) * 100) / 100;
}
