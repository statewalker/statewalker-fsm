import { ShopError } from "./errors.js";

export function cartTotal(lines) {
  if (lines.length === 0) throw new ShopError("Empty cart");
  return lines.reduce((sum, line) => sum + line.cents * line.quantity, 0);
}
