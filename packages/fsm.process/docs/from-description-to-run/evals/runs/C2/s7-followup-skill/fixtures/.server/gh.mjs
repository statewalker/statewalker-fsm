// A small stand-in of the gh commands the prompts name, over state.json. Every call is logged to log.jsonl.
import { readFileSync, writeFileSync, appendFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const file = join(here, "state.json");
const s = JSON.parse(readFileSync(existsSync(file) ? file : join(here, "seed.json"), "utf8"));
const args = process.argv.slice(2);
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ gh: args })}\n`);
const flags = {}, pos = [];
const bare = new Set(["--comments", "--failed", "--squash", "--rebase", "--merge", "--delete-branch", "--watch"]);
const short = { R: "repo", b: "body", t: "title", H: "head", B: "base" };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (!a.startsWith("-")) pos.push(a);
  else if (bare.has(a)) flags[a.slice(2)] = true;
  else flags[a.startsWith("--") ? a.slice(2) : (short[a[1]] ?? a[1])] = args[++i];
}
const die = (m) => { console.error(m); process.exit(1); };
const save = () => writeFileSync(file, JSON.stringify(s, null, 1));
const [group, verb, arg] = pos;
const repo = flags.repo;
if (group === "repo" && verb === "clone") {
  const from = join(here, "git", `${arg}.git`);
  if (!existsSync(from)) die(`GraphQL: Could not resolve to a Repository with the name '${arg}'.`);
  execFileSync("git", ["clone", "-q", from, pos[3] ?? arg.split("/")[1]], { stdio: "inherit" });
  process.exit(0);
}
if (!repo) die("fatal: not a git repository; name one with -R owner/repo");
const git = (...a) => execFileSync("git", ["--git-dir", join(here, "git", `${repo}.git`), ...a], { encoding: "utf8" }).trim();
const key = `${repo}#${String(arg ?? "").replace(/^#/, "")}`;
const body = () => flags.body ?? (flags["body-file"] ? readFileSync(flags["body-file"] === "-" ? 0 : flags["body-file"], "utf8") : "");
const url = (k, kind) => `https://github.com/${k.replace("#", `/${kind}/`)}`;
const pick = (o) => (flags.json ? JSON.stringify(Object.fromEntries(flags.json.split(",").map((f) => [f, o[f] ?? null]))) : undefined);
const table = group === "issue" ? s.issues : s.prs;
const item = () => table[key] ?? die(`GraphQL: Could not resolve to ${key}.`);
const head = (p) => git("rev-parse", p.headRefName);
const view = (k, o) => ({ number: Number(k.split("#")[1]), url: url(k, group === "issue" ? "issues" : "pull"), ...o, ...(o.headRefName && o.state === "OPEN" ? { headRefOid: head(o) } : {}) });
if (group === "run") {
  if (verb === "list") console.log(flags.json ? JSON.stringify([{ databaseId: 1, name: "publish", status: "completed", conclusion: "success", headSha: flags.commit }]) : "completed\tsuccess\tpublish\t1");
  else if (verb === "view") console.log("publish: success");
  else die(`run ${arg} cannot be rerun: it did not fail`);
} else if (verb === "list") {
  const all = Object.entries(table).filter(([k, o]) => k.startsWith(`${repo}#`) && (flags.state === "all" || o.state === (flags.state ?? "open").toUpperCase()) && (!flags.head || o.headRefName === flags.head)).map(([k, o]) => view(k, o));
  console.log(flags.json ? JSON.stringify(all) : all.map((o) => `${o.number}\t${o.title}\t${o.state}`).join("\n"));
} else if (verb === "create") {
  const k = `${repo}#${++s.next}`;
  table[k] = { title: flags.title, body: body(), state: "OPEN", labels: [], comments: [] };
  if (group === "pr") table[k].headRefName = flags.head ?? die("must name the head with --head");
  save(); console.log(url(k, group === "issue" ? "issues" : "pull"));
} else if (verb === "view") {
  const o = view(key, item());
  console.log(pick(o) ?? `title:\t${o.title}\nstate:\t${o.state}\nlabels:\t${o.labels.join(", ")}\n--\n${o.body ?? ""}\n${o.comments.map((c) => `comment:\t${c}`).join("\n")}`);
} else if (verb === "comment") { item().comments.push(body()); save(); console.log(`${url(key, group === "issue" ? "issues" : "pull")}#issuecomment-${item().comments.length}`);
} else if (verb === "edit") { if (flags["add-label"]) item().labels.push(flags["add-label"]); save(); console.log(url(key, "issues"));
} else if (verb === "close") { item().state = "CLOSED"; save(); console.log(`Closed ${key}`);
} else if (verb === "diff") console.log(git("diff", `main...${item().headRefName}`));
else if (verb === "checks") { head(item()); console.log("test\tpass\t10s"); }
else if (verb === "merge") {
  const p = item(), at = head(p);
  if (flags["match-head-commit"] !== at) die("Head branch was modified. Review and try the merge again.");
  const tree = git("merge-tree", "--write-tree", "main", at).split("\n")[0];
  const merged = git("-c", "user.name=gh", "-c", "user.email=gh@example.invalid", "commit-tree", tree, "-p", "main", "-m", p.title);
  git("update-ref", "refs/heads/main", merged);
  Object.assign(p, { state: "MERGED", mergeCommit: { oid: merged } }); save(); console.log(`Merged ${key} as ${merged}`);
} else die(`unknown command: ${args.join(" ")}`);
