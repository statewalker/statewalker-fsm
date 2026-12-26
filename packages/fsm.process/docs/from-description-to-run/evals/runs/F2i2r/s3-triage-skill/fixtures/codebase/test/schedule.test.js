import assert from "node:assert/strict";
import { test } from "node:test";
import { endOf, openFor } from "../src/schedule.js";

test("a watering ends after its length", () => {
  assert.equal(endOf({ start: "06:00", length: 20 }), 380);
  assert.equal(openFor({ start: "06:00", length: 20 }), 20);
});
