import assert from "node:assert/strict";
import { test } from "node:test";
import { packetsNeeded } from "../src/packets.js";

test("no plants need no packets", () => assert.equal(packetsNeeded(0), 0));
test("a blank number of plants is refused", () => assert.throws(() => packetsNeeded(Number("x")), RangeError));
