import { test } from "node:test";
import assert from "node:assert/strict";
import { paginate } from "../src/paginate.js";
test("page 2 starts after page 1", () => assert.deepEqual(paginate([1, 2, 3, 4, 5], 2, 2), [3, 4]));
