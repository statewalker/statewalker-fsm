import assert from "node:assert";
import { test } from "node:test";
import { handle } from "../src/api.mjs";
import { shelf } from "../src/shelf.mjs";

test("a note is on the shelf", () => {
  assert.equal(handle("POST", "/notes", "Pruning|Cut in winter").status, 201);
  assert.match(shelf(), /<li>Pruning<\/li>/);
});
