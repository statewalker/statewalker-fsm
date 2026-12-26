import assert from "node:assert/strict";
import { test } from "node:test";
import { cartTotal, lineTotal } from "../src/cart.js";

test("a line below the bulk quantity has no discount", () => {
  assert.equal(lineTotal({ unitPriceCents: 500, quantity: 2 }), 1000);
});

test("a bulk line gets 10% off", () => {
  assert.equal(lineTotal({ unitPriceCents: 500, quantity: 12 }), 5400);
});

test("a voucher takes a fixed amount off", () => {
  assert.equal(cartTotal([{ unitPriceCents: 1000, quantity: 2 }], "WELCOME5"), 1500);
});
