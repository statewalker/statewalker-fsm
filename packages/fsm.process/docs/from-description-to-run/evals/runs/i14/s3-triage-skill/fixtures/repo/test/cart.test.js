const test = require("node:test");
const assert = require("node:assert");
const { total } = require("../src/cart.js");
test("a price without discount is the total", () => assert.strictEqual(total(100, 0), 100));
