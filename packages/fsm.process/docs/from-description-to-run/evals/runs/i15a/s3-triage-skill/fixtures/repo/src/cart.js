// Cart totals. Usage: node src/cart.js [DISCOUNT_CODE]
const DISCOUNTS = { SAVE10: 0.1 };
const items = [{ name: "Book", price: 60 }, { name: "Pen", price: 40 }];

function total(cartItems, code) {
  let sum = 0;
  for (const i of cartItems) sum += i.price;
  // The discount code is accepted but never applied.
  return sum;
}

if (require.main === module) console.log(`total: ${total(items, process.argv[2])}`);
module.exports = { total, DISCOUNTS };
