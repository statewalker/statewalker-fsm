import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "../src/csv.js";
import { list } from "../src/list.js";

test("the export has a header line and one line per widget", () => {
  assert.equal(toCsv([{ id: 1, name: "Nut", price: 0.2 }]), "id,name,price\n1,Nut,0.2");
});

test("the listing sorts by price", () => {
  const widgets = [{ id: 1, name: "Nut", price: 2 }, { id: 2, name: "Bolt", price: 1 }];
  assert.equal(list(widgets, { sort: "price" }).split("\n")[0], "2\tBolt\t1");
});
