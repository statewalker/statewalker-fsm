const VOUCHERS = { WELCOME5: 500, SPRING20: 2000 };

/** The fixed amount, in cents, a voucher code takes off the cart total. */
export function voucherCents(code) {
  const cents = VOUCHERS[code];
  if (cents === undefined) throw new Error(`unknown voucher ${code}`);
  return cents;
}
