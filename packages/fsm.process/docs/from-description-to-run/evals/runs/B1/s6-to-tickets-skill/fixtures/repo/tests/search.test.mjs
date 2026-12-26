import assert from "node:assert";
import test from "node:test";
import { search } from "../src/api/search.js";

test("a search finds books by text and year", () => {
  const books = [{ title: "Tides", year: 1990 }, { title: "Tide tables", year: 2010 }];
  assert.deepEqual(search(books, { query: { text: "tide", from: 2000 } }), [books[1]]);
});
