// A small stand-in for GitHub's CLI: issues, labels, sub-issues and blocked-by links of three
// repositories. acme/shop has native blocking links; acme/legacy answers 404 to them; acme/locked
// refuses issues after the second. State: state.json; every call is a line of log.jsonl.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const seed = JSON.parse(readFileSync(join(here, "issues.json"), "utf8"));
const state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, "utf8")) : seed;
const args = process.argv.slice(2);
const save = () => writeFileSync(stateFile, JSON.stringify(state, null, 2));
const die = (m) => { console.error(m); process.exit(1); };
const log = (op, x) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ op, ...x })}\n`);
const opts = (names) => names.flatMap((n) => args.flatMap((a, i) => (a === n ? [args[i + 1]] : a.startsWith(`${n}=`) ? [a.slice(n.length + 1)] : [])));
const show = (repo, i) => ({ id: i.id, number: i.number, title: i.title, body: i.body, state: i.state, labels: i.labels.map((name) => ({ name })), comments: i.comments, url: `https://github.com/${repo}/issues/${i.number}` });

if (args[0] === "issue") {
  const repo = opts(["-R", "--repo"])[0];
  if (!repo) die("fatal: not a git repository with a GitHub remote; use -R OWNER/REPO");
  const r = state[repo] ?? die(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);
  const find = (n) => r.issues.find((i) => i.number === Number(String(n).replace(/^.*[/#]/, ""))) ?? die(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}.`);
  const op = args[1];
  if (op === "view") {
    const i = show(repo, find(args[2]));
    const fields = opts(["--json"])[0];
    if (fields) console.log(JSON.stringify(Object.fromEntries(fields.split(",").map((f) => [f, i[f]]))));
    else if (args.includes("--comments")) console.log(i.comments.map((c) => `author:\t${c.author.login}\n--\n${c.body}\n--`).join("\n"));
    else console.log(`title:\t${i.title}\nstate:\t${i.state}\nlabels:\t${i.labels.map((l) => l.name).join(", ")}\nnumber:\t${i.number}\n--\n${i.body}`);
  } else if (op === "list") {
    const list = r.issues.map((i) => show(repo, i));
    const fields = opts(["--json"])[0];
    console.log(fields ? JSON.stringify(list.map((i) => Object.fromEntries(fields.split(",").map((f) => [f, i[f]])))) : list.map((i) => `${i.number}\t${i.state}\t${i.title}\t${i.labels.map((l) => l.name).join(", ")}`).join("\n"));
  } else if (op === "create") {
    const title = opts(["--title", "-t"])[0] ?? die("must provide `--title` and `--body` when not running interactively");
    const file = opts(["--body-file", "-F"])[0];
    const body = file ? readFileSync(file === "-" ? 0 : file, "utf8") : (opts(["--body", "-b"])[0] ?? die("must provide `--title` and `--body` when not running interactively"));
    const labels = opts(["--label", "-l"]).flatMap((l) => l.split(","));
    for (const l of labels) if (!r.labels.includes(l)) die(`could not add label: '${l}' not found`);
    if (r.maxNew !== undefined && r.issues.filter((i) => i.made).length >= r.maxNew) die("GraphQL: You have been temporarily blocked from content creation. Please retry your request again later. (createIssue)");
    const number = Math.max(0, ...r.issues.map((i) => i.number)) + 1;
    r.issues.push({ id: 900000 + number, number, title, body, state: "OPEN", labels, comments: [], made: true });
    save();
    log("create", { repo, number, title, labels, body });
    console.log(`https://github.com/${repo}/issues/${number}`);
  } else if (["close", "edit", "comment", "reopen", "delete"].includes(op)) {
    const i = find(args[2]);
    if (op === "close") i.state = "CLOSED";
    if (op === "edit") {
      i.title = opts(["--title", "-t"])[0] ?? i.title;
      const file = opts(["--body-file", "-F"])[0];
      i.body = file ? readFileSync(file, "utf8") : (opts(["--body", "-b"])[0] ?? i.body);
      i.labels = [...new Set([...i.labels, ...opts(["--add-label"]).flatMap((l) => l.split(","))])];
    }
    if (op === "comment") i.comments.push({ author: { login: "agent" }, body: opts(["--body", "-b"])[0] ?? "" });
    save();
    log(op, { repo, number: i.number });
    console.log(`https://github.com/${repo}/issues/${i.number}`);
  } else die(`unknown command "${op}" for "gh issue"`);
} else if (args[0] === "api") {
  const path = args.find((a) => /^\/?repos\//.test(a)) ?? die("unknown endpoint");
  const m = /repos\/([^/]+\/[^/]+)\/issues\/(\d+)(?:\/(sub_issues|dependencies\/blocked_by))?$/.exec(path) ?? die("gh: Not Found (HTTP 404)");
  const r = state[m[1]] ?? die("gh: Not Found (HTTP 404)");
  const i = r.issues.find((x) => x.number === Number(m[2])) ?? die("gh: Not Found (HTTP 404)");
  const post = opts(["--method", "-X"])[0] === "POST";
  const field = Object.fromEntries(opts(["-F", "-f", "--field", "--raw-field"]).map((f) => f.split("=")));
  const jq = opts(["--jq", "-q"])[0];
  if (!m[3]) console.log(jq === ".id" ? i.id : JSON.stringify(show(m[1], i)));
  else {
    if (m[3] !== "sub_issues" && !r.native) die("gh: Not Found (HTTP 404)");
    const key = m[3] === "sub_issues" ? "subIssues" : "blockedBy";
    i[key] ??= [];
    if (post) {
      const id = Number(field.sub_issue_id ?? field.issue_id);
      const other = r.issues.find((x) => x.id === id) ?? die("gh: Validation Failed (HTTP 422)");
      i[key].push(other.number);
      save();
      log(key === "subIssues" ? "addSubIssue" : "addBlockedBy", { repo: m[1], number: i.number, other: other.number });
    }
    console.log(JSON.stringify(i[key].map((n) => show(m[1], r.issues.find((x) => x.number === n)))));
  }
} else if (args[0] === "label" && args[1] === "list") {
  const repo = opts(["-R", "--repo"])[0] ?? die("fatal: use -R OWNER/REPO");
  console.log((state[repo] ?? die("Could not resolve to a Repository")).labels.join("\n"));
} else if (args[0] === "auth") console.log("github.com\n  ✓ Logged in to github.com");
else die(`unknown command "${args[0]}" for "gh"`);
