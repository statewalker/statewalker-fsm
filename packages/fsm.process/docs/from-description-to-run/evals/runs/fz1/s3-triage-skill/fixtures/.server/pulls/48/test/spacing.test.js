import assert from "node:assert/strict";
import { test } from "node:test";
import { spacingInCm } from "../src/spacing.js";

test("inches become whole centimetres", () => assert.equal(spacingInCm(12), 30));
