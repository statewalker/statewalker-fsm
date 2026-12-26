import assert from "node:assert/strict";
import { test } from "node:test";
import { slugify } from "../src/slug.js";

test("words are joined by dashes, in lower case", () => {
  assert.equal(slugify("Hello World"), "hello-world");
});
