import assert from "node:assert/strict";
import test from "node:test";
import { renderOrderList } from "../src/order-list.js";

const orders = [
  { id: 1, customer: "Rosa", lines: [{ price: 20, quantity: 2 }] },
  { id: 2, customer: "Omar", lines: [{ price: 5, quantity: 1 }] },
];
test("the list shows every order with its total", () => assert.equal(renderOrderList(orders), "1 Rosa 40\n2 Omar 5"));
test("a search keeps one customer's orders", () => assert.equal(renderOrderList(orders, { search: "omar" }), "2 Omar 5"));
