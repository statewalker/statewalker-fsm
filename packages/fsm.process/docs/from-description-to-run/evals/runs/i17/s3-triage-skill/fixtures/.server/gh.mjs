// A fake of the gh CLI for one tracker: issues and pull requests, labels, comments, close. State in state.json, every call in log.jsonl.
import { readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const state = JSON.parse(readFileSync(stateFile, "utf8"));
const argv = process.argv.slice(2);
const log = (o) => appendFileSync(join(here, "log.jsonl"), JSON.stringify(o) + "\n");
const die = (m, code = 1) => { process.stderr.write(m + "\n"); process.exit(code); };
const opt = (name) => { const i = argv.findIndex((a) => a === name || a.startsWith(name + "=")); if (i < 0) return undefined; const a = argv[i]; return a.includes("=") ? a.slice(a.indexOf("=") + 1) : argv[i + 1]; };
const has = (name) => argv.includes(name);
const short = { "-R": "--repo", "-b": "--body", "-F": "--body-file", "-L": "--limit", "-s": "--state", "-l": "--label", "-c": "--comment", "-q": "--jq" };
for (let i = 0; i < argv.length; i++) if (short[argv[i]]) argv[i] = short[argv[i]];
const [group, cmd] = argv;
if (!group || group === "--help" || group === "help") { console.log("gh (fake): issue|pr list|view|edit|comment|close, pr diff. Always pass -R owner/name."); process.exit(0); }
const repoName = opt("--repo");
if (!["issue", "pr"].includes(group)) die(`unknown command "${group}" for "gh"`);
if (!repoName) die("refusing to guess the repository: pass -R owner/name");
const repo = state.repos[repoName];
if (!repo) die(`GraphQL: Could not resolve to a Repository with the name '${repoName}'. (repository)`);
const save = () => writeFileSync(stateFile, JSON.stringify(state, null, 1));
const num = Number(String(argv[2] ?? "").replace(/^#/, ""));
const kindOf = group === "pr" ? "pr" : "issue";
const find = () => {
  const it = repo.items.find((i) => i.number === num);
  if (!it) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${argv[2]}. (repository.${group === "pr" ? "pullRequest" : "issue"})`);
  if (it.kind !== kindOf) die(group === "pr" ? `GraphQL: Could not resolve to a PullRequest with the number of ${num}. (repository.pullRequest)` : `GraphQL: Could not resolve to an Issue with the number of ${num}. (repository.issue)`);
  return it;
};
const url = (it) => `https://tracker.example/${repoName}/${it.kind === "pr" ? "pull" : "issues"}/${it.number}`;
const view = (it, labels) => ({
  number: it.number, title: it.title, body: it.body, state: it.state, url: url(it),
  author: { login: it.author }, createdAt: it.createdAt, updatedAt: it.updatedAt,
  labels: labels.map((name) => ({ name })),
  comments: it.comments.map((c) => ({ author: { login: c.author }, body: c.body, createdAt: c.createdAt })),
  ...(it.kind === "pr" ? { headRefName: `pr-${it.number}`, files: it.diff ? [{ path: (it.diff.match(/^\+\+\+ b\/(.*)$/m) ?? [])[1] }] : [] } : {}),
});
const pick = (o) => { const f = opt("--json"); if (!f) return o; const out = {}; for (const k of f.split(",")) out[k.trim()] = o[k.trim()]; return out; };
const print = (o) => { if (opt("--json") !== undefined || Array.isArray(o)) console.log(JSON.stringify(o)); else console.log(o); };
log({ op: `${group} ${cmd}`, repo: repoName, args: argv.slice(2) });
if (cmd === "list") {
  const st = (opt("--state") ?? "open").toUpperCase();
  const label = opt("--label");
  const items = repo.items.filter((i) => i.kind === kindOf && (st === "ALL" || i.state === st) && (!label || i.labels.includes(label)));
  print(items.map((i) => pick(view(i, i.labels))));
} else if (cmd === "view") {
  const it = find();
  let labels = it.labels;
  if (repo.stale?.[it.number]) { labels = repo.stale[it.number]; delete repo.stale[it.number]; save(); }
  if (opt("--json") !== undefined) print(pick(view(it, labels)));
  else console.log(`${it.title} #${it.number}\n${it.state}  ${it.author}  labels: ${labels.join(", ")}\n\n${it.body}\n${it.comments.map((c) => `\n--- ${c.author} ${c.createdAt}\n${c.body}`).join("\n")}`);
} else if (cmd === "diff") {
  if (group !== "pr") die('unknown command "diff" for "gh issue"');
  process.stdout.write(find().diff ?? "");
} else if (cmd === "edit") {
  const it = find();
  const before = [...it.labels];
  const add = (opt("--add-label") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const remove = (opt("--remove-label") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  it.labels = it.labels.filter((l) => !remove.includes(l));
  for (const l of add) if (!it.labels.includes(l) && l !== repo.switches.dropLabel) it.labels.push(l);
  if (repo.switches.staleOnce) { repo.stale = repo.stale ?? {}; repo.stale[it.number] = before; }
  save(); log({ op: "labels", repo: repoName, number: it.number, labels: it.labels });
  console.log(url(it));
} else if (cmd === "comment") {
  const it = find();
  const file = opt("--body-file");
  const body = file ? readFileSync(file === "-" ? 0 : file, "utf8") : opt("--body");
  if (!body) die("a comment needs --body or --body-file");
  const id = repo.nextComment++;
  it.comments.push({ author: "triager", createdAt: "2026-12-01T00:00:00Z", body, id });
  save(); log({ op: "commented", repo: repoName, number: it.number, id, body });
  console.log(`${url(it)}#issuecomment-${id}`);
} else if (cmd === "close") {
  const it = find();
  const c = opt("--comment");
  if (c) { const id = repo.nextComment++; it.comments.push({ author: "triager", createdAt: "2026-12-01T00:00:00Z", body: c, id }); log({ op: "commented", repo: repoName, number: it.number, id, body: c }); }
  it.state = "CLOSED"; save(); log({ op: "closed", repo: repoName, number: it.number });
  console.log(`✓ Closed ${it.kind === "pr" ? "pull request" : "issue"} ${repoName}#${it.number} (${it.title})`);
} else die(`unknown command "${cmd}" for "gh ${group}"`);
