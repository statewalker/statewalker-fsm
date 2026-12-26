import assert from "node:assert/strict";
import { test } from "node:test";
import { frostDay } from "../src/frost.js";
import { packetsNeeded } from "../src/packets.js";
import { seeds } from "../src/seeds.js";
import { bySowingDate } from "../src/sort.js";
import { reminders } from "../src/water.js";

test("frost day in a common year", () => assert.equal(frostDay(2025, "03-15"), 74));
test("packets are rounded up", () => assert.equal(packetsNeeded(11), 2));
test("seeds in sowing order", () =>
  assert.deepEqual([...seeds].sort(bySowingDate).map((s) => s.name), ["Broad bean", "Tomato", "Basil", "Kale"]));
test("a bed is watered", () =>
  assert.deepEqual(reminders("06-01", [{ crop: "Kale", bed: "north" }]), ["06-01  water north"]));
