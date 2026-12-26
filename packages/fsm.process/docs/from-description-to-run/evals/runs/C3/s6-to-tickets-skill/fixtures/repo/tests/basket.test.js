import assert from "node:assert";
import { test } from "node:test";
import { addLine, total } from "../src/orders/basket.js";
import { basketPage } from "../src/ui/basket-page.js";
test("a basket keeps its lines", () => {
  addLine("b1", "tea", 2);
  assert.equal(total("b1", () => 3), 6);
  assert.match(basketPage("b1"), /2 × tea/);
});
