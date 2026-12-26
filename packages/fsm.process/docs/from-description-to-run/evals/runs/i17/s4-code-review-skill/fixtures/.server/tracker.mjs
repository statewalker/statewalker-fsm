// The fake issue tracker's CLI: `tracker show <number> -R <repository>` prints the issue as Markdown.
// Every call is logged to .server/log.jsonl; a call naming no repository is refused, as a real tool would act on whatever it finds.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const r = args.indexOf("-R");
const repo = r >= 0 ? args[r + 1] : undefined;
const rest = args.filter((_, i) => i !== r && i !== r + 1);
appendFileSync(join(here, "log.jsonl"), JSON.stringify({ op: rest[0] ?? "", args: rest.slice(1), repo: repo ?? null }) + "\n");
if (!repo) { console.error("tracker: name the repository with -R <path>"); process.exit(2); }
if (rest[0] !== "show" || !/^#?\d+$/.test(rest[1] ?? "")) { console.error("usage: tracker show <number> -R <repository>"); process.exit(2); }
const f = join(here, "issues", `${rest[1].replace("#", "")}.md`);
if (!existsSync(f)) { console.error(`tracker: issue ${rest[1]} not found`); process.exit(1); }
process.stdout.write(readFileSync(f, "utf8"));
