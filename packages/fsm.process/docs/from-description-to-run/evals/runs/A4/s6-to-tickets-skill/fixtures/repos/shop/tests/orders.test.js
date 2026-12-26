import assert from "node:assert/strict";
import { test } from "node:test";
import { getOrder } from "../src/api/orders.js";
import { orderPage } from "../src/ui/order-page.js";

test("a customer reads their own order with its total", () => {
  const { status, body } = getOrder("o1", { id: "c1", role: "customer" });
  assert.equal(status, 200);
  assert.equal(body.total, 3000);
  assert.match(orderPage(body), /30\.00 EUR/);
});

test("a customer cannot read another customer's order", () => {
  assert.equal(getOrder("o3", { id: "c1", role: "customer" }).status, 403);
});
