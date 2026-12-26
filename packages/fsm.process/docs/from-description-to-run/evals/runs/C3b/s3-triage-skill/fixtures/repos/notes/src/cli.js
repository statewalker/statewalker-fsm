import { readFileSync } from "node:fs";
import { exportNotes } from "./export.js";
import { byDate, byTitle } from "./sort.js";

const [command, file, ...args] = process.argv.slice(2);
const notes = JSON.parse(readFileSync(file, "utf8"));

if (command === "list") {
  const by = args.includes("--sort") ? args[args.indexOf("--sort") + 1] : "title";
  const sorted = by === "date" ? byDate(notes) : byTitle(notes);
  for (const n of sorted) console.log(`${n.date} ${n.title}`);
} else if (command === "export") {
  console.log(exportNotes(notes));
} else if (command === "html") {
  console.log(`<ul>${notes.map((n) => `<li>${n.title}</li>`).join("")}</ul>`);
}
