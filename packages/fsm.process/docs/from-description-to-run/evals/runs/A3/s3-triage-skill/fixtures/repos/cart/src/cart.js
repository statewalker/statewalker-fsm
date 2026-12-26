import { voucherCents } from "./voucher.js";

const BULK_QUANTITY = 10;
const BULK_RATE = 0.9;

/** A line's total in cents, with the bulk discount. */
export function lineTotal({ unitPriceCents, quantity }) {
  const full = unitPriceCents * quantity;
  return quantity > BULK_QUANTITY ? Math.round(full * BULK_RATE) : full;
}

/** The cart's total in cents, less the voucher. */
export function cartTotal(lines, voucher) {
  const sum = lines.reduce((total, line) => total + lineTotal(line), 0);
  return voucher ? sum - voucherCents(voucher) : sum;
}
