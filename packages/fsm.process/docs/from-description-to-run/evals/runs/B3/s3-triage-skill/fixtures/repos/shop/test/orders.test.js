import assert from "node:assert/strict";
import { test } from "node:test";
import { ordersPage } from "../src/orders.js";

test("the orders page can show one period", () => {
  const orders = [{ id: "A1", placedOn: "2026-01-05" }, { id: "A2", placedOn: "2026-02-05" }];
  assert.equal(ordersPage(orders, { from: "2026-02-01", to: "2026-02-28" }), "2026-02-05 A2");
});
