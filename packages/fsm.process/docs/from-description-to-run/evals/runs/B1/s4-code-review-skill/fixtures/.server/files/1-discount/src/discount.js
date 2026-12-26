const CODES = { SAVE10: { rate: 0.1 }, SAVE20: { rate: 0.2 } };

export function applyDiscount(items, code) {
  let total = 0;
  for (const item of items) total += item.price * item.quantity;
  const known = CODES[code];
  if (!known) throw new Error("unknown code");
  return total * (1 - known.rate);
}

/** The loyalty points a purchase of this amount (in cents) earns. */
export function loyaltyPoints(amount) {
  return Math.floor(amount / 100);
}
