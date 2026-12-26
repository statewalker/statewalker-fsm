import assert from "node:assert";
import { test } from "node:test";
import { listArticles } from "../src/api/articles.js";

test("a list has ten items a page", () => {
  const rows = Array.from({ length: 11 }, (_, i) => ({ id: i, title: `t${i}`, published_at: 100 - i }));
  const page = listArticles({ all: () => rows });
  assert.equal(page.items.length, 10);
  assert.equal(page.next, 91);
});
