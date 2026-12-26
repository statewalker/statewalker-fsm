import assert from "node:assert/strict";
import { test } from "node:test";
import { parseRange } from "@acme/parser";

test("a single page", () => assert.deepEqual(parseRange("3"), { start: 3, end: 3 }));
test("a range", () => assert.deepEqual(parseRange("3-7"), { start: 3, end: 7 }));
test("not a range", () => assert.throws(() => parseRange("x"), RangeError));
