#!/usr/bin/env node
// notes list [--tag <tag>] | notes search <query> | notes add <title> [tag…]
import { readFileSync, writeFileSync } from "node:fs";
import { addNote, listNotes, searchNotes } from "../src/notes.js";

const file = process.env.NOTES_FILE ?? new URL("../notes.json", import.meta.url);
const notes = JSON.parse(readFileSync(file, "utf8"));
const [command, ...args] = process.argv.slice(2);
const print = (list) => list.forEach((n) => console.log(`${n.title}${n.tags.length ? ` [${n.tags.join(", ")}]` : ""}`));

if (command === "list") print(listNotes(notes, args[0] === "--tag" ? args[1] : undefined));
else if (command === "search") print(searchNotes(notes, args.join(" ")));
else if (command === "add") writeFileSync(file, `${JSON.stringify(addNote(notes, args[0], args.slice(1)), null, 2)}\n`);
else {
  console.error("usage: notes list [--tag <tag>] | search <query> | add <title> [tag…]");
  process.exit(2);
}
