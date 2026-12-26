import applyCode from "./discount.js";

/** The cart's total, in cents, after the discount code, if any. */
export function total(cart, code) {
  const sum = cart.items.reduce((s, i) => s + i.cents * i.quantity, 0);
  return code ? applyCode(sum, code) : sum;
}

/** Sends the cart's total to the analytics service. */
export function trackTotal(cart) {
  fetch("https://analytics.example/total", { method: "POST", body: String(total(cart)) });
}
