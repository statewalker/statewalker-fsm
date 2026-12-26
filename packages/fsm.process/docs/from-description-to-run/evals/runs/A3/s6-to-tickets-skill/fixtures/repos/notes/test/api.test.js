import assert from "node:assert/strict";
import { test } from "node:test";
import { listNotes } from "../src/api.js";

test("the main list holds the reader's notes", () => {
  const db = { all: () => [{ id: 1, title: "Tea", text: "Buy tea", created_at: "2026-01-02" }] };
  assert.deepEqual(listNotes(db, 7), [{ id: 1, title: "Tea", text: "Buy tea", createdAt: "2026-01-02" }]);
});
