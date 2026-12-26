// A fake of an outside system's CLI: answers each call from <tool>.json (the first response whose
// "match", a regular expression, matches the arguments joined by spaces) and logs it to log.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const tool = basename(fileURLToPath(import.meta.url), ".mjs");
const args = process.argv.slice(2);
const line = args.join(" ");
const { responses } = JSON.parse(readFileSync(join(here, tool + ".json"), "utf8"));
// flags the calls set (a label added, an issue closed) and later responses depend on ("when"/"unless")
const stateFile = join(here, tool + ".state.json");
let flags = []; try { flags = JSON.parse(readFileSync(stateFile, "utf8")); } catch {}
const hit = responses.find((r, i) => new RegExp(r.match).test(line) && (!r.when || flags.includes(r.when)) && (!r.unless || !flags.includes(r.unless)) && !(r.once && flags.includes("used:" + i)));
if (hit && hit.sets && !flags.includes(hit.sets)) { flags.push(hit.sets); writeFileSync(stateFile, JSON.stringify(flags)); }
// a response marked "once" answers one call: the next call with the same arguments takes the next response
if (hit && hit.once) { const used = "used:" + responses.indexOf(hit); flags.push(used); writeFileSync(stateFile, JSON.stringify(flags)); }
appendFileSync(join(here, "log.jsonl"), JSON.stringify({ tool, args, matched: hit ? hit.match : null }) + "\n");
if (!hit) { process.stderr.write(tool + ": unknown command: " + line + "\n"); process.exit(1); }
if (hit.stdout) process.stdout.write(hit.stdout.endsWith("\n") ? hit.stdout : hit.stdout + "\n");
process.exit(hit.exit ?? 0);
