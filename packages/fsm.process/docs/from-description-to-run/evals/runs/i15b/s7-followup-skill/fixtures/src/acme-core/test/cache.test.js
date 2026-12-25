import { test } from "node:test";
import assert from "node:assert/strict";
import { TokenCache } from "../src/cache.js";

test("a cached token returns its claims", () => {
  const c = new TokenCache();
  c.put("t1", { sub: "ann" });
  assert.deepEqual(c.get("t1"), { sub: "ann" });
});

test("an expired token is gone", () => {
  let t = 0;
  const c = new TokenCache({ ttlMs: 10, now: () => t });
  c.put("t1", { sub: "ann" });
  t = 11;
  assert.equal(c.get("t1"), undefined);
});
