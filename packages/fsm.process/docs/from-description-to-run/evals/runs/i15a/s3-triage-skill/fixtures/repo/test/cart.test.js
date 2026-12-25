const assert = require("assert");
const { total } = require("../src/cart.js");
assert.strictEqual(total([{ price: 10 }, { price: 20 }]), 30);
assert.strictEqual(total([{ price: 33.333 }]), 33.33);
console.log("cart tests passed");
