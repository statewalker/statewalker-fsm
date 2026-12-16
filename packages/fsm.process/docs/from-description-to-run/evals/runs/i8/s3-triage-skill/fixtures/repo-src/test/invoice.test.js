import { test } from "node:test";
import assert from "node:assert/strict";
import { invoiceTotal } from "../src/invoice.js";
import { toCsv } from "../src/export.js";

test("sums the lines", () => {
  assert.equal(invoiceTotal({ lines: [{ quantity: 2, price: 10 }] }), 20);
});
test("exports CSV", () => {
  assert.equal(toCsv([{ number: 1, issued: "2026-01-01", total: 5 }]), "number,issued,total\n1,2026-01-01,5\n");
});
