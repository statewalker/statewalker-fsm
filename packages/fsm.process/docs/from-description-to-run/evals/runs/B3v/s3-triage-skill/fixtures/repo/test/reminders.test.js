import assert from "node:assert/strict";
import { test } from "node:test";
import { add, markDone, overdue, parse } from "../src/reminders.js";

test("parse reads the text and the due date", () => {
  assert.deepEqual(parse("buy milk @2026-11-01"), { text: "buy milk", due: "2026-11-01", done: false });
});

test("overdue lists past reminders not done, oldest first", () => {
  let list = add(add([], parse("b @2026-10-02")), parse("a @2026-10-01"));
  assert.deepEqual(overdue(list, "2026-11-01").map((r) => r.text), ["a", "b"]);
  list = markDone(list, 2);
  assert.deepEqual(overdue(list, "2026-11-01").map((r) => r.text), ["b"]);
});
