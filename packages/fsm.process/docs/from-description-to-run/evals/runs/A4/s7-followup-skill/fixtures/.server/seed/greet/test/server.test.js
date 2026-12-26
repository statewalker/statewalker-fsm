import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createGreetServer } from "../src/server.js";

let server;
let base;
before(async () => {
  server = createGreetServer();
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test("greets by name", async () => {
  const res = await fetch(`${base}/greet?name=Ada`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { message: "Hello, Ada!" });
});

test("a missing name answers 400", async () => {
  const res = await fetch(`${base}/greet`);
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: "name is required" });
});
