// A fake of the tracker's CLI: the few `gh issue|pr` commands triage needs, over tracker.json. Logs every call.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const db = join(here, "state.json");
const items = JSON.parse(readFileSync(existsSync(db) ? db : join(here, "tracker.json"), "utf8"));
const die = (m) => { console.error(m); process.exit(1); };
const argv = process.argv.slice(2);
const [group, op] = argv;
const alias = { "-R": "--repo", "-b": "--body", "-F": "--body-file", "-c": "--comment", "-l": "--label", "-s": "--state", "-L": "--limit", "-r": "--reason" };
const flags = {};
const rest = [];
for (let i = 2; i < argv.length; i++) {
  let a = argv[i];
  let val;
  if (a.startsWith("--") && a.includes("=")) [a, val] = [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)];
  a = alias[a] ?? a;
  if (!a.startsWith("--")) { rest.push(a); continue; }
  if (a === "--comments" || (a === "--comment" && op === "view")) { flags["--comments"] = [true]; continue; }
  (flags[a] ??= []).push(val ?? argv[++i]);
}
const one = (f) => flags[f]?.[0];
const many = (f) => (flags[f] ?? []).flatMap((x) => x.split(",")).map((x) => x.trim()).filter(Boolean);
if (!["issue", "pr"].includes(group)) die(`unknown command "${group ?? ""}" for "gh"`);
if (one("--repo") !== "acme/shop") die(one("--repo") ? `GraphQL: Could not resolve to a Repository with the name '${one("--repo")}'.` : "no git remotes found; pass -R OWNER/REPO");
if (flags["--jq"] || flags["--search"] || flags["--template"]) die("this gh has no --jq, --search or --template: read the JSON");
const log = (e) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(e)}\n`);
const save = () => writeFileSync(db, JSON.stringify(items, null, 2));
const shape = (i) => ({ ...i, author: { login: i.author }, labels: i.labels.map((name) => ({ name })), comments: i.comments.map((c) => ({ ...c, author: { login: c.author } })), updatedAt: i.comments.at(-1)?.createdAt ?? i.createdAt, isCrossRepository: i.authorAssociation === "NONE" });
const pickFields = (i) => Object.fromEntries(one("--json").split(",").map((k) => [k, shape(i)[k] ?? null]));
if (op === "list") {
  log({ op: "list", group });
  const state = (one("--state") ?? "open").toUpperCase();
  const out = items.filter((i) => Boolean(i.isPR) === (group === "pr") && (state === "ALL" || i.state === state) && many("--label").every((l) => i.labels.includes(l))).reverse();
  console.log(flags["--json"] ? JSON.stringify(out.map(pickFields)) : out.map((i) => [i.number, i.state, i.title, i.labels.join(", "), i.createdAt].join("\t")).join("\n"));
  process.exit(0);
}
const n = Number(String(rest[0] ?? "").replace(/^.*[/#]/, ""));
const item = items.find((i) => i.number === n && (group === "issue" || i.isPR));
if (!item) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${rest[0]}.`);
const say = (body) => {
  item.comments.push({ author: "triage-bot", createdAt: "2026-01-20T09:00:00Z", body });
  log({ op: "comment", number: n, body });
  return `${item.url}#comment-${item.comments.length}`;
};
if (op === "view") {
  log({ op: "view", number: n });
  if (flags["--json"]) console.log(JSON.stringify(pickFields(item)));
  else {
    console.log(`title:\t${item.title}\nstate:\t${item.state}\nauthor:\t${item.author}\nlabels:\t${item.labels.join(", ")}\nnumber:\t${n}\nurl:\t${item.url}\n--\n${item.body}`);
    if (flags["--comments"]) for (const c of item.comments) console.log(`--\nauthor:\t${c.author}\ncreated:\t${c.createdAt}\n${c.body}`);
  }
} else if (op === "edit") {
  item.labels = [...new Set([...item.labels.filter((l) => !many("--remove-label").includes(l)), ...many("--add-label")])];
  log({ op: "edit", number: n, labels: item.labels }); save(); console.log(item.url);
} else if (op === "comment") {
  const body = one("--body") ?? (one("--body-file") ? readFileSync(one("--body-file") === "-" ? 0 : one("--body-file"), "utf8") : die("--body or --body-file required"));
  console.log(say(body)); save();
} else if (op === "close") {
  if (one("--comment")) say(one("--comment"));
  item.state = "CLOSED"; log({ op: "close", number: n }); save(); console.log(`Closed ${item.url}`);
} else if (group === "pr" && op === "diff") console.log(execFileSync("git", ["-C", join(here, "../repos/shop"), "diff", `main...${item.branch}`], { encoding: "utf8" }));
else if (group === "pr" && op === "checkout") execFileSync("git", ["checkout", item.branch], { stdio: "inherit" });
else die(`unknown command "${op}" for "gh ${group}"`);
