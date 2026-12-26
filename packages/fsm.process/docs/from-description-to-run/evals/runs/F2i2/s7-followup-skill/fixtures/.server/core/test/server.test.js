import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createApp } from "../src/server.js";

async function get(sessions, id) {
  const app = createApp({ sessions });
  app.listen(0);
  await once(app, "listening");
  const res = await fetch(`http://127.0.0.1:${app.address().port}/me`, { headers: id ? { "x-session": id } : {} });
  const body = await res.json();
  app.close();
  return { status: res.status, body };
}

test("a live session answers its user", async () => {
  const sessions = new Map([["s1", { user: "ana", expiresAt: Date.now() + 60_000 }]]);
  assert.deepEqual(await get(sessions, "s1"), { status: 200, body: { user: "ana" } });
});

test("an unknown session is refused", async () => {
  assert.equal((await get(new Map(), "nope")).status, 401);
});
