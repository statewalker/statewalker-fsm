// Prices are whole cents (docs/adr/0001-prices-in-cents.md).
const BULK_QUANTITY = 10;
const BULK_RATE = 0.1;

export function lineTotal({ price, quantity }) {
  const total = price * quantity;
  return quantity > BULK_QUANTITY ? Math.round(total * (1 - BULK_RATE)) : total;
}

export function cartTotal(lines) {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0);
}

export function displayName(name) {
  return name.length > 40 ? `${name.slice(0, 40)}…` : name;
}

export function voucherMatches(voucher, typed) {
  return voucher.code === typed.trim();
}
