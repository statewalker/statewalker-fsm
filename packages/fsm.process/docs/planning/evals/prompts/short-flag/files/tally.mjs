#!/usr/bin/env node
// tally.mjs <file>...: lines and words of text files
import { readFileSync } from "node:fs";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("usage: tally.mjs <file>...");
  process.exit(2);
}
let failed = false;
let lines = 0;
let words = 0;
for (const file of files) {
  try {
    const text = readFileSync(file, "utf8");
    const l = text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
    const w = text.split(/\s+/).filter(Boolean).length;
    lines += l;
    words += w;
    console.log(`${l}\t${w}\t${file}`);
  } catch {
    console.error(`cannot read ${file}`);
    failed = true;
  }
}
if (files.length > 1) console.log(`${lines}\t${words}\ttotal`);
process.exit(failed ? 1 : 0);
