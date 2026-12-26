import assert from "node:assert/strict";
import { test } from "node:test";
import { truncate } from "@acme/strkit";

test("a short text is left as it is", () => {
  assert.equal(truncate("short", 10), "short");
});

test("a cut text ends with an ellipsis", () => {
  assert.ok(truncate("a longer text", 5).endsWith("…"));
});
