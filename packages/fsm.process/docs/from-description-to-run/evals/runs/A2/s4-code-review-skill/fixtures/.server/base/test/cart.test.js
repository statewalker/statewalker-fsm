import assert from "node:assert/strict";
import { test } from "node:test";
import { addItem, createCart, sumItems } from "../src/cart.js";

test("the total is the sum of the items' prices", () => {
  const cart = createCart();
  addItem(cart, { name: "Mug", priceCents: 900 });
  addItem(cart, { name: "Pen", priceCents: 150 });
  assert.equal(sumItems(cart), 1050);
});
