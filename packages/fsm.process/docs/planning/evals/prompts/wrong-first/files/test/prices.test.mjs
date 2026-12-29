import assert from "node:assert/strict";
import { test } from "node:test";
import { createPrices } from "../src/prices.mjs";

test("a price is asked for once", async () => {
  const prices = createPrices({ supplier: async () => 100 });
  assert.equal(await prices.get("AB-1"), 100);
  assert.equal(await prices.get("AB-1"), 100);
  assert.equal(prices.stats().calls, 1);
});

test("a changed price is shown", async () => {
  let price = 100;
  const prices = createPrices({ supplier: async () => price });
  await prices.get("AB-1");
  price = 120;
  prices.changed("AB-1");
  assert.equal(await prices.get("AB-1"), 120);
});
