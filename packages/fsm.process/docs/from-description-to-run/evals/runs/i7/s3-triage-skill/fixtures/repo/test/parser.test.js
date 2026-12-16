import { test } from "node:test";
import assert from "node:assert";
import { parse } from "../src/parser.js";
test("reports a token error", () => assert.throws(() => parse("a}}"), /token/));
