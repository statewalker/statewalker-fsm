import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createItemServer } from "../src/server.js";

async function items(query) {
  const server = createItemServer({ items: ["a", "b", "c"] });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/items${query}`);
    return await response.json();
  } finally {
    server.close();
  }
}

test("without a limit every item is listed", async () => {
  assert.deepEqual(await items(""), ["a", "b", "c"]);
});
test("a limit lists the first items", async () => {
  assert.deepEqual(await items("?limit=2"), ["a", "b"]);
});
