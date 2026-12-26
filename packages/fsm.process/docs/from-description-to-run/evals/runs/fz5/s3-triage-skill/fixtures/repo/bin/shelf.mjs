#!/usr/bin/env node
import { listing } from "../src/listing.mjs";
import { add, load, remove, save, search, sortBooks } from "../src/shelf.mjs";

const file = process.env.SHELF_FILE ?? "shelf.json";
const [command, ...args] = process.argv.slice(2);
const books = load(file);

if (command === "add") {
  const [isbn, year, ...title] = args;
  save(file, add(books, { isbn, year, title: title.join(" ") }));
} else if (command === "remove") save(file, remove(books, args[0]));
else if (command === "search") console.log(listing(search(books, args.join(" "))));
else if (command === "list") {
  const at = args.indexOf("--sort");
  console.log(listing(sortBooks(books, at < 0 ? "title" : args[at + 1])));
} else {
  console.error("usage: shelf add|list|search|remove");
  process.exitCode = 2;
}
