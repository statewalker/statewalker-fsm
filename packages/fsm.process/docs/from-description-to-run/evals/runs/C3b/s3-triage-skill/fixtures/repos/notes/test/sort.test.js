import assert from "node:assert/strict";
import { test } from "node:test";
import { byDate } from "../src/sort.js";

test("byDate puts the newest first", () => {
  const sorted = byDate([{ date: "2026-01-02" }, { date: "2026-01-09" }]);
  assert.equal(sorted[0].date, "2026-01-09");
});
