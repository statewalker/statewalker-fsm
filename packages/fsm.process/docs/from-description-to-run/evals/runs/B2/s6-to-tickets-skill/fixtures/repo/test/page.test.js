import assert from "node:assert/strict";
import test from "node:test";
import { orderPage } from "../src/orders/page.js";
test("a delivered order says so", () => {
  assert.match(orderPage({ orders: [{ id: 1, status: "delivered" }] }, 1), /Delivered/);
});
