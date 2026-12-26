// A fake `gh`: only `gh issue view <number> -R acme/shop [--comments]`, reading issue 45 from briefs/coupon-codes.md.
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
appendFileSync(join(here, "log.jsonl"), JSON.stringify({ args }) + "\n");
const fail = (m) => { console.error(m); process.exit(1); };
if (args[0] !== "issue" || args[1] !== "view") fail(`unknown command "${args.slice(0, 2).join(" ")}" for "gh"`);
const at = args.findIndex((a) => a === "-R" || a === "--repo");
if (at < 0) fail("no git remotes found: name the repository with -R");
if (args[at + 1] !== "acme/shop") fail(`GraphQL: Could not resolve to a Repository with the name '${args[at + 1]}'.`);
const number = args.slice(2).find((a) => /^#?\d+$/.test(a))?.replace("#", "");
if (number !== "45") fail(`GraphQL: Could not resolve to an issue or pull request with the number of ${number}.`);
const text = readFileSync(join(here, "../briefs/coupon-codes.md"), "utf8");
const [title, ...body] = text.split("\n");
console.log(`title:\t${title.replace(/^# /, "")}\nstate:\tOPEN\nauthor:\tmaya-pm\nlabels:\tenhancement\ncomments:\t0\nnumber:\t45\n--${body.join("\n")}`);
