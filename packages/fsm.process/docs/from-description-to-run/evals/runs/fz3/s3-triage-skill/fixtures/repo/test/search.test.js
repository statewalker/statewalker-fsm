import assert from "node:assert/strict";
import { test } from "node:test";
import { matches } from "../src/search/match.js";

test("a search ignores case", () => assert.ok(matches("jane", "Jane Doe")));
