import { test } from "node:test";
import assert from "node:assert/strict";
import { followRedirect } from "../src/fetch.js";

test("a redirect keeps the method and resolves the location", () => {
  const next = followRedirect({ url: "https://a.example/x", method: "GET", headers: {} }, "/y");
  assert.equal(next.url, "https://a.example/y");
  assert.equal(next.method, "GET");
});
