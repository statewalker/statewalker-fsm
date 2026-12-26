import assert from "node:assert/strict";
import { test } from "node:test";
import { listing } from "../src/listing.mjs";
import { add, remove, search, sortBooks } from "../src/shelf.mjs";

const emma = { isbn: "9780141439587", title: "Emma", year: 1815 };
const emma2 = { isbn: "9780198837756", title: "Emma", year: 2022 };
const dune = { isbn: "9780441172719", title: "Dune", year: 1965 };

test("adds a book by its ISBN, hyphens dropped", () => {
  assert.deepEqual(add([], { isbn: "978-0-14-143958-7", title: "Emma", year: "1815" }), [emma]);
});
test("removes only the book with that ISBN", () => {
  assert.deepEqual(remove([emma, emma2, dune], emma2.isbn), [emma, dune]);
});
test("searches titles in any case", () => {
  assert.deepEqual(search([emma, dune], "DUN"), [dune]);
});
test("sorts by title or by year", () => {
  assert.deepEqual(sortBooks([emma, dune]), [dune, emma]);
  assert.deepEqual(sortBooks([dune, emma], "year"), [emma, dune]);
});
test("lists one book per line", () => {
  assert.equal(listing([dune]), "Dune  1965  9780441172719");
});
