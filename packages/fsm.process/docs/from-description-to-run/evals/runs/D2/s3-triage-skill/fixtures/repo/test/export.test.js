import test from "node:test";
import assert from "node:assert";
import { toCsv } from "../src/export.js";
test("writes the header", () => assert.ok(toCsv([]).startsWith("id")));
