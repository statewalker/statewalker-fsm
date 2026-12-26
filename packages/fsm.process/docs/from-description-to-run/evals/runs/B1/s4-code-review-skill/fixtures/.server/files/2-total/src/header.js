import { cartTotal } from "./cart.js";

/** The header's text for this cart. */
export function headerText(items) {
  return `Cart: ${cartTotal(items)}`;
}
