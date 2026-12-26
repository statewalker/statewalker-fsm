import { test } from "node:test";
import assert from "node:assert/strict";
import { add, cart, total } from "../src/cart.js";
test("total adds the items", () => assert.equal(total(add(cart(), { sku: "a", price: 100 })), 100));
