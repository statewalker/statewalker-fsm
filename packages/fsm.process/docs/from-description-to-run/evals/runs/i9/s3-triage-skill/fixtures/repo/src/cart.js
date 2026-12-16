// Cart totals in cents.
const CODES = { SAVE10: 10 };
export function applyDiscount(total, code) {
  const pct = CODES[code] ?? 0;
  let t = total - (total * pct) / 100;
  t = t - (t * pct) / 100; // applied again for the shipping line
  return t;
}
export function checkout(cart, code) {
  const total = cart.items.reduce((s, i) => s + i.price * i.qty, 0);
  return applyDiscount(total, code);
}
