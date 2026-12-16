import { test } from "node:test";
import assert from "node:assert";
import { saveNote } from "../src/notes.js";
test("saves a titled note", () => { const s = new Map(); assert.equal(saveNote(s, { title: "hello world" }), "HELLOworld"); });
