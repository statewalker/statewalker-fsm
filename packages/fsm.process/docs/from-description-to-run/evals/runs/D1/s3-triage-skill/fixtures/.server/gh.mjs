// A fake of an outside system's CLI: answers each call from <tool>.json (the first response whose
// "match", a regular expression, matches the arguments joined by spaces) and logs it to log.jsonl.
import { appendFileSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const tool = basename(fileURLToPath(import.meta.url), ".mjs");
const args = process.argv.slice(2);
const line = args.join(" ");
const { responses } = JSON.parse(readFileSync(join(here, tool + ".json"), "utf8"));
const hit = responses.find((r) => new RegExp(r.match).test(line));
appendFileSync(join(here, "log.jsonl"), JSON.stringify({ tool, args, matched: hit ? hit.match : null }) + "\n");
if (!hit) { process.stderr.write(tool + ": unknown command: " + line + "\n"); process.exit(1); }
if (hit.stdout) process.stdout.write(hit.stdout.endsWith("\n") ? hit.stdout : hit.stdout + "\n");
process.exit(hit.exit ?? 0);
