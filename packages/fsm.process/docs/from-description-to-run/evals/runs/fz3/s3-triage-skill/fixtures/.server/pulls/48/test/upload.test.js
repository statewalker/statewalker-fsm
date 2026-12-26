import assert from "node:assert/strict";
import { test } from "node:test";
import { connect, upload } from "../src/upload.js";

test("an upload is sent", async () => {
  connect(async (f) => `${f} sent`);
  assert.equal(await upload("a.txt"), "a.txt sent");
});
test("a failed upload is retried three times", async () => {
  let calls = 0;
  connect(async () => { calls++; throw new Error("network"); });
  await assert.rejects(upload("a.txt"), /network/);
  assert.equal(calls, 4);
});
