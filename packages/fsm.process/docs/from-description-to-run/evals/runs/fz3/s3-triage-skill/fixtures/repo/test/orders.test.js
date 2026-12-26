import assert from "node:assert/strict";
import { test } from "node:test";
import { addOrder, orders } from "../src/app.js";
import { total } from "../src/orders/total.js";

test("orders are listed by number", () => {
  addOrder({ number: 2 });
  addOrder({ number: 1 });
  assert.deepEqual(orders().map((o) => o.number), [1, 2]);
});
test("a total is cut to the cent", () => assert.equal(total(9995), "9.99"));
