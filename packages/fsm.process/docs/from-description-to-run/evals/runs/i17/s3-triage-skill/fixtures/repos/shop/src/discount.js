// A discount code takes a percentage off an amount in cents (ADR 0001: money is integer cents).
const CODES = { SAVE10: 10, SAVE25: 25 };
function applyDiscount(cents, code) {
  const pct = CODES[code] ?? 0;
  return cents - Math.round((cents * pct) / 100);
}
module.exports = { applyDiscount, CODES };
