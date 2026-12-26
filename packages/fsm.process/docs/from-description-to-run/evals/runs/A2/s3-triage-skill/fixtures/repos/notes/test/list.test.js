import assert from "node:assert/strict";
import { test } from "node:test";
import { sortNotes } from "../src/list.js";

test("sorts by title when asked", () => {
  const notes = [{ title: "b", created: "1" }, { title: "a", created: "2" }];
  assert.deepEqual(sortNotes(notes, "title").map((n) => n.title), ["a", "b"]);
});
