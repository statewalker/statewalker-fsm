import assert from "node:assert/strict";
import { test } from "node:test";
import { toIcs } from "../src/ics.js";
import { nextWatering, plan } from "../src/schedule.js";

test("the next watering is an interval after the last", () => {
  assert.equal(nextWatering("basil", "2026-04-01"), "2026-04-04");
  assert.equal(nextWatering("ficus", "2026-04-01"), "2026-04-11");
});

test("a plan crosses into the next month", () => {
  assert.deepEqual(plan("mint", "2026-04-27", 3), ["2026-04-29", "2026-05-01", "2026-05-03"]);
});

test("an export has one event per watering", () => {
  assert.equal(toIcs("fern", plan("fern", "2026-04-01")).split("BEGIN:VEVENT").length - 1, 5);
});
