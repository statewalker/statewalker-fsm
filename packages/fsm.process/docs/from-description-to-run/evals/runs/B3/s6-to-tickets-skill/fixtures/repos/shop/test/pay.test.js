import assert from "node:assert/strict";
import test from "node:test";
import { pay } from "../src/checkout/api.js";

test("a bank card pays the whole total", () => {
  const order = { id: 1, totalCents: 2500 };
  pay(order, "4111", { charge: (_, cents) => cents });
  assert.equal(order.paidCents, 2500);
});
