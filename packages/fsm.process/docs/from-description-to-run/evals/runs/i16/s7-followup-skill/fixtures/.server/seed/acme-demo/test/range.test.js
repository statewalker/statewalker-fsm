import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRange } from "../src/range.js";

test("parses a range", () => {
  assert.deepEqual(parseRange("2-5"), { from: 2, to: 5 });
});

test("rejects text that is no range", () => {
  assert.throws(() => parseRange("two"), SyntaxError);
});
