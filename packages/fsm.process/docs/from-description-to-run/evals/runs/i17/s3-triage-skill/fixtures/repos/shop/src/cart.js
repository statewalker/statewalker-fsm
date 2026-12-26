// The cart: line items in cents and an optional discount code.
const { applyDiscount } = require("./discount");
const { roundCents } = require("./round");

function lineTotal(item) {
  return roundCents(item.unitCents * item.qty);
}
function total(cart) {
  const sum = cart.items.reduce((s, i) => s + lineTotal(i), 0);
  return sum; // the cart's discount code is never applied here
}
module.exports = { total, lineTotal, applyDiscount };
