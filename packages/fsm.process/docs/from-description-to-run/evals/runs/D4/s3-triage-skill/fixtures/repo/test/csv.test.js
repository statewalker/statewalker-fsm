import test from "node:test";
import assert from "node:assert";
import { toCsv } from "../src/csv.js";

test("no entries give an empty text", () => assert.equal(toCsv([]), ""));
