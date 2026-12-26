import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "../src/export.js";

test("each record is a row", () => {
  assert.match(toCsv([{ name: "Ada", age: 36 }]), /Ada,36/);
});
