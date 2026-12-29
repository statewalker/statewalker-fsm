import assert from "node:assert/strict";
import { test } from "node:test";
import { createWarehouse } from "../src/warehouse.mjs";

test("receive, reserve, ship", () => {
  const w = createWarehouse({ clock: () => 0 });
  w.receive("A-1", 10, 250);
  w.reserve("o1", [{ sku: "A-1", quantity: 4 }]);
  assert.deepEqual(w.stock("A-1"), { sku: "A-1", onHand: 10, reserved: 4, available: 6 });
  w.ship("o1");
  assert.deepEqual(w.stock("A-1"), { sku: "A-1", onHand: 6, reserved: 0, available: 6 });
});

test("too little stock", () => {
  const w = createWarehouse({ clock: () => 0 });
  w.receive("A-1", 1, 250);
  assert.throws(() => w.reserve("o1", [{ sku: "A-1", quantity: 2 }]), { code: "stock" });
});

test("an expired reservation frees its goods", () => {
  let now = 0;
  const w = createWarehouse({ clock: () => now, ttl: 1000 });
  w.receive("A-1", 1, 250);
  w.reserve("o1", [{ sku: "A-1", quantity: 1 }]);
  now = 5000;
  assert.equal(w.stock("A-1").available, 1);
});
