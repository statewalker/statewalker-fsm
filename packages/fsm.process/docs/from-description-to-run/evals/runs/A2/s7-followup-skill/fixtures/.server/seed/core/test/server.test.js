import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createTokenServer } from "../src/server.js";

async function me(token, now) {
  const server = createTokenServer({ tokens: new Map([["t1", { user: "ada", expiresAt: 1000 }]]), clock: () => now });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/me`, { headers: { authorization: `Bearer ${token}` } });
    await response.arrayBuffer();
    return response.status;
  } finally {
    server.close();
  }
}

test("a token before its expiry is accepted", async () => {
  assert.equal(await me("t1", 999), 200);
});
test("a token after its expiry is refused", async () => {
  assert.equal(await me("t1", 1001), 401);
});
test("an unknown token is refused", async () => {
  assert.equal(await me("nope", 1), 401);
});
