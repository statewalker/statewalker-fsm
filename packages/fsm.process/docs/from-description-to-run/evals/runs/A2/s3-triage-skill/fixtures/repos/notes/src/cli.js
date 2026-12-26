import { readFileSync } from "node:fs";
import { formatDate } from "./date.js";
import { exportNotes } from "./export.js";
import { sortNotes } from "./list.js";
import { searchNotes } from "./search.js";

const notes = JSON.parse(readFileSync(new URL("../notes.json", import.meta.url), "utf8"));
const [command, ...args] = process.argv.slice(2);
const show = (list) => list.forEach((n) => console.log(`${formatDate(n.created)}  ${n.title}`));

if (command === "list") show(sortNotes(notes, args[0] === "--sort" ? args[1] : undefined));
else if (command === "search") show(searchNotes(notes, args[0] ?? ""));
else if (command === "export") console.log(exportNotes(notes));
else {
  console.error("usage: node src/cli.js list [--sort title] | search <word> | export");
  process.exit(2);
}
