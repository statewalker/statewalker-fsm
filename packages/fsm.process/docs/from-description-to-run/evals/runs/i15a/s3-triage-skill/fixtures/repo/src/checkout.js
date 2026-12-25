// Checkout. Usage: node src/checkout.js (checks out an empty cart)
function checkout(cart) {
  const first = cart.items[0];
  return `charged for ${first.name} and ${cart.items.length - 1} more`;
}
if (require.main === module) console.log(checkout({}));
module.exports = { checkout };
