import assert from "node:assert/strict";
import { test } from "node:test";
import { Queue } from "../index.js";

test("size counts the items added", () => {
  const q = new Queue();
  q.add("a");
  q.add("b");
  assert.equal(q.size, 2);
});

test("take gives what there is when the queue holds fewer items", () => {
  const q = new Queue();
  q.add("a");
  q.add("b");
  assert.deepEqual(q.take(5), ["a", "b"]);
  assert.equal(q.size, 0);
});
