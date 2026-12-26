import assert from "node:assert/strict";
import { test } from "node:test";
import { addNote, listNotes, searchNotes } from "../src/notes.js";

const notes = [
  { title: "Buy Milk", tags: ["home"] },
  { title: "Call the bank", tags: [] },
];

test("add keeps the earlier notes", () => assert.equal(addNote(notes, "New").length, 3));
test("list filters by tag", () => assert.deepEqual(listNotes(notes, "home"), [notes[0]]));
test("search finds a title", () => assert.deepEqual(searchNotes(notes, "milk"), [notes[0]]));
