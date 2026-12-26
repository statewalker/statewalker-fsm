import assert from "node:assert/strict";
import { test } from "node:test";
import { cartTotal } from "../src/cart.js";

test("eleven pieces get the bulk discount", () => {
  assert.equal(cartTotal([{ sku: "mug", price: 100, quantity: 11 }]), 990);
});
test("a small line pays the full price", () => {
  assert.equal(cartTotal([{ sku: "mug", price: 100, quantity: 2 }]), 200);
});
