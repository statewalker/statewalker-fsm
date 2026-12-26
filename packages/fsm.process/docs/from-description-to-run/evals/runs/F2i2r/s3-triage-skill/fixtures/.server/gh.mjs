// A stand-in for the tracker's CLI: issues and pull requests kept in items.json beside this file, every call in log.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const file = join(here, "items.json");
const items = JSON.parse(readFileSync(file, "utf8"));
const args = process.argv.slice(2);
const log = (o) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(o)}\n`);
const die = (m) => { log({ args, error: m }); console.error(m); process.exit(1); };

const BOOL = new Set(["--comments", "--closed", "--web"]);
const SHORT = { "-R": "--repo", "-b": "--body", "-F": "--body-file", "-l": "--label", "-s": "--state", "-S": "--search", "-L": "--limit", "-c": "--comment", "-r": "--reason", "-q": "--jq", "-t": "--title" };
const flags = {};
const rest = [];
for (let i = 0; i < args.length; i++) {
  let a = args[i];
  if (!a.startsWith("-") || a === "-") { rest.push(a); continue; }
  let v;
  if (a.startsWith("--") && a.includes("=")) { v = a.slice(a.indexOf("=") + 1); a = a.slice(0, a.indexOf("=")); }
  a = SHORT[a] ?? a;
  if (a === "--comments") { flags[a] = [true]; continue; }
  if (v === undefined) v = BOOL.has(a) ? true : args[++i];
  (flags[a] ??= []).push(v);
}
const [group, verb, ref] = rest;
const one = (f) => flags[f]?.at(-1);
const list = (f) => (flags[f] ?? []).flatMap((x) => String(x).split(",")).map((x) => x.trim()).filter(Boolean);
if (group === "auth") { console.log("github.com\n  Logged in to github.com account maintainer"); process.exit(0); }
if (!["issue", "pr", "label"].includes(group)) die(`gh ${rest.join(" ")}: not available here`);
const repo = one("--repo");
if (!repo) die("no git remotes found: name the repository with -R OWNER/REPO");
if (repo !== "acme/garden") die(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);
if (one("--jq")) die("gh: --jq is not available here, read the JSON");
const kind = group === "pr" ? "PR" : "issue";
const url = (i) => `https://github.com/acme/garden/${i.kind === "PR" ? "pull" : "issues"}/${i.number}`;
const shown = (i, fields) => Object.fromEntries(fields.map((f) => [f, f === "url" ? url(i) : f === "closed" ? i.state !== "OPEN" : (i[f] ?? null)]));

if (group === "label") {
  const names = ["bug", "enhancement", "needs-triage", "needs-info", "agent-ready", "human-ready", "wontfix"];
  log({ op: "label-list" });
  console.log(one("--json") ? JSON.stringify(names.map((name) => ({ name }))) : names.join("\n"));
} else if (verb === "list") {
  const state = (one("--state") ?? "open").toUpperCase();
  const labels = list("--label");
  const got = items.filter((i) => i.kind === kind && (state === "ALL" || i.state === state) && labels.every((l) => i.labels.some((x) => x.name === l)));
  log({ op: "list", kind });
  console.log(one("--json") ? JSON.stringify(got.map((i) => shown(i, list("--json")))) : got.map((i) => [i.number, i.state, i.title, i.labels.map((l) => l.name).join(", "), i.createdAt].join("\t")).join("\n"));
} else {
  const n = Number(String(ref ?? "").replace(/^#/, "").split("/").at(-1));
  const item = items.find((i) => i.number === n && i.kind === kind);
  if (!item) die(`GraphQL: Could not resolve to ${kind === "PR" ? "a PullRequest" : "an issue or pull request"} with the number of ${ref}. (repository.${kind === "PR" ? "pullRequest" : "issue"})`);
  const save = () => writeFileSync(file, JSON.stringify(items, null, 2));
  const comment = (body) => {
    const c = { author: { login: "maintainer" }, createdAt: "2026-04-01T09:00:00Z", url: `${url(item)}#issuecomment-${100 + item.comments.length}`, body };
    item.comments.push(c);
    save();
    log({ op: "comment", number: n, body });
    return c.url;
  };
  if (verb === "view") {
    log({ op: "view", number: n });
    if (one("--json")) console.log(JSON.stringify(shown(item, list("--json"))));
    else {
      console.log(`title:\t${item.title}\nstate:\t${item.state}\nauthor:\t${item.author.login}\nlabels:\t${item.labels.map((l) => l.name).join(", ")}\ncomments:\t${item.comments.length}\nnumber:\t${n}\n--\n${item.body}`);
      if (flags["--comments"]) for (const c of item.comments) console.log(`--\nauthor:\t${c.author.login}\ncreated:\t${c.createdAt}\n--\n${c.body}`);
    }
  } else if (verb === "comment") {
    const from = one("--body-file");
    const body = from ? readFileSync(from === "-" ? 0 : from, "utf8") : one("--body");
    if (!body) die("a comment needs --body or --body-file");
    console.log(comment(body));
  } else if (verb === "edit") {
    const add = list("--add-label");
    const remove = list("--remove-label");
    item.labels = [...item.labels.filter((l) => !remove.includes(l.name) && !add.includes(l.name)), ...add.map((name) => ({ name }))];
    save();
    log({ op: "edit", number: n, add, remove });
    console.log(url(item));
  } else if (verb === "close") {
    if (one("--comment")) comment(one("--comment"));
    item.state = "CLOSED";
    save();
    log({ op: "close", number: n });
    console.log(`Closed ${kind} acme/garden#${n} (${item.title})`);
  } else die(`gh ${group} ${verb}: not available here`);
}
