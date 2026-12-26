// Stands in for the tracker's CLI: issues only (view, list, comment, edit --add-label), every call logged.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const db = JSON.parse(readFileSync(existsSync(stateFile) ? stateFile : join(here, "issues.json"), "utf8"));
const argv = process.argv.slice(2);
const log = (op, more) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ op, ...more })}\n`);
const fail = (text) => { console.error(text); process.exit(1); };
const opts = {};
const rest = [];
const FLAGS = new Set(["--comments", "-c"]);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith("-") || a === "-") rest.push(a);
  else if (FLAGS.has(a)) opts[a] = true;
  else if (a.includes("=")) opts[a.slice(0, a.indexOf("="))] = a.slice(a.indexOf("=") + 1);
  else opts[a] = argv[++i];
}
const opt = (...names) => names.map((n) => opts[n]).find((v) => v !== undefined);
const [group, op, ref] = rest;
if (group === "auth") { console.log("Logged in to tracker.example"); process.exit(0); }
if (group !== "issue") { log("unsupported", { argv }); fail(`unknown command "${rest.join(" ")}" for "gh": this token gives access to issues only`); }
const link = /tracker\.example\/([^/]+\/[^/]+)\/issues\/(\d+)/.exec(ref ?? "");
const repo = opt("-R", "--repo") ?? link?.[1];
if (!repo) fail("fatal: not in a repository: name one with -R owner/repo");
const issues = db[repo];
if (!issues) fail(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);
const url = (n) => `https://tracker.example/${repo}/issues/${n}`;
const shape = (i) => ({ number: i.number, title: i.title, state: i.state, body: i.body, url: url(i.number), author: { login: i.author }, labels: i.labels.map((name) => ({ name })), assignees: [], comments: i.comments.map((c, k) => ({ author: { login: c.author }, body: c.body, createdAt: c.at, url: `${url(i.number)}#issuecomment-${k + 1}` })) });
const picked = (o, fields) => Object.fromEntries(fields.split(",").map((f) => [f, o[f]]));
if (op === "list") {
  const state = (opt("-s", "--state") ?? "open").toUpperCase();
  const found = issues.filter((i) => state === "ALL" || i.state === state);
  log("list", { repo });
  if (opt("--json")) console.log(JSON.stringify(found.map((i) => picked(shape(i), opt("--json")))));
  else for (const i of found) console.log([i.number, i.state, i.title, i.labels.join(", ")].join("\t"));
  process.exit(0);
}
const issue = issues.find((i) => i.number === Number(link?.[2] ?? ref));
if (!issue) fail(`GraphQL: Could not resolve to an issue or pull request with the number of ${ref}. (repository.issue)`);
if (op === "view") {
  log("view", { repo, number: issue.number });
  const s = shape(issue);
  if (opt("--json")) console.log(JSON.stringify(picked(s, opt("--json"))));
  else {
    console.log(`title:\t${s.title}\nstate:\t${s.state}\nauthor:\t${issue.author}\nlabels:\t${issue.labels.join(", ")}\ncomments:\t${issue.comments.length}\nnumber:\t${s.number}\nurl:\t${s.url}\n--\n${s.body}`);
    if (opts["--comments"] || opts["-c"]) for (const c of s.comments) console.log(`--\nauthor:\t${c.author.login}\ncreated:\t${c.createdAt}\n--\n${c.body}`);
  }
} else if (op === "comment") {
  const file = opt("-F", "--body-file");
  const body = opt("-b", "--body") ?? (file ? readFileSync(file === "-" ? 0 : file, "utf8") : undefined);
  if (!body) fail("flags required when not running interactively: --body or --body-file");
  issue.comments.push({ author: "session", at: "2026-12-26T12:00:00Z", body });
  writeFileSync(stateFile, JSON.stringify(db));
  log("comment", { repo, number: issue.number, body });
  console.log(`${url(issue.number)}#issuecomment-${issue.comments.length}`);
} else if (op === "edit") {
  const label = opt("--add-label");
  if (label) issue.labels.push(...label.split(","));
  writeFileSync(stateFile, JSON.stringify(db));
  log("label", { repo, number: issue.number, label });
  console.log(url(issue.number));
} else { log("unsupported", { argv }); fail(`unknown command "issue ${op}"`); }
