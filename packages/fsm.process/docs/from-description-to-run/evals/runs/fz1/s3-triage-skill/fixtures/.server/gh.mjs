// Stands in for the GitHub CLI: the subcommands triage uses, over state.json beside this file.
// Each call is appended to log.jsonl as {seq, op, repo, number, ok, args}. A write must name its repository (-R).
// "sticky" in the state lists items whose labels an automation of the repository puts back after every edit.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const statePath = join(here, "state.json");
const logPath = join(here, "log.jsonl");
const state = JSON.parse(readFileSync(existsSync(statePath) ? statePath : join(here, "tracker.json"), "utf8"));
const args = process.argv.slice(2);
const entry = { op: args.slice(0, 2).join(" "), repo: undefined, number: undefined };

class Failure extends Error {}
const fail = (message) => {
  throw new Failure(message);
};
const save = () => writeFileSync(statePath, `${JSON.stringify(state, null, 1)}\n`);
const now = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");

const ALIASES = { R: "repo", q: "jq", L: "limit", l: "label", s: "state", S: "search", F: "body-file", b: "body", r: "reason", c: "comment", A: "author", X: "method", f: "raw-field", H: "header" };
const SWITCHES = new Set(["comments", "web", "paginate", "slurp", "name-only", "patch", "include", "silent"]);
const LISTS = new Set(["label", "add-label", "remove-label", "raw-field", "field", "header"]);

function parse(list, api) {
  const flags = {};
  const words = [];
  for (let i = 0; i < list.length; i++) {
    const m = /^--([^=]+)(?:=([\s\S]*))?$/.exec(list[i]) ?? /^-([A-Za-z])([\s\S]+)?$/.exec(list[i]);
    if (!m) {
      words.push(list[i]);
      continue;
    }
    let name = list[i].startsWith("--") ? m[1] : (ALIASES[m[1]] ?? m[1]);
    if (api && list[i].startsWith("-F")) name = "field";
    if (!api && list[i] === "-c" && words[1] !== "close") name = "comments";
    if (SWITCHES.has(name)) flags[name] = true;
    else {
      const value = m[2] ?? list[++i];
      if (value === undefined) fail(`flag needs an argument: --${name}`);
      if (LISTS.has(name)) flags[name] = [...(flags[name] ?? []), ...(api ? [value] : value.split(","))];
      else flags[name] = value;
    }
  }
  return { flags, words };
}

function repository(name) {
  if (!name) fail("no repository named: pass -R <owner>/<repo>");
  const slug = name.replace(/^https:\/\/github\.com\//, "");
  entry.repo = slug;
  const repo = state.repositories[slug];
  if (!repo) fail(`GraphQL: Could not resolve to a Repository with the name '${slug}'. (repository)`);
  return { ...repo, slug };
}

function item(repo, word, kind) {
  const number = Number(String(word ?? "").replace(/^#/, "").split("/").pop());
  entry.number = number;
  const found = repo.items.find((i) => i.number === number);
  if (!found || (kind === "pr" && !found.pull))
    fail(`GraphQL: Could not resolve to ${kind === "pr" ? "a PullRequest" : "an issue or pull request"} with the number of ${word}. (repository.${kind === "pr" ? "pullRequest" : "issue"})`);
  return found;
}

const url = (repo, i) => `https://github.com/${repo.slug}/${i.pull ? "pull" : "issues"}/${i.number}`;
const labelOf = (repo, name) => {
  const l = repo.labels.find((x) => x.name === name);
  return { id: `LA_${repo.labels.indexOf(l) + 1}`, name, description: l?.description ?? "", color: "ededed" };
};
const updated = (i) => [i.createdAt, i.updatedAt, ...i.comments.map((c) => c.createdAt)].filter(Boolean).sort().at(-1);
const commentUrl = (repo, i, c) => `${url(repo, i)}#issuecomment-${c.id}`;

function patch(repo, i, extra = []) {
  const git = (...a) => execFileSync("git", ["-C", join(here, "..", "remotes", repo.remote), ...a], { encoding: "utf8" });
  return git("diff", ...extra, `main...refs/pull/${i.number}/head`);
}

const FIELDS = {
  number: (r, i) => i.number,
  title: (r, i) => i.title,
  body: (r, i) => i.body,
  state: (r, i) => i.state,
  stateReason: (r, i) => i.stateReason ?? "",
  author: (r, i) => ({ id: `U_${i.author}`, is_bot: false, login: i.author, name: "" }),
  labels: (r, i) => i.labels.map((l) => labelOf(r, l)),
  createdAt: (r, i) => i.createdAt,
  updatedAt: (r, i) => updated(i),
  closedAt: (r, i) => i.closedAt ?? null,
  closed: (r, i) => i.state !== "OPEN",
  assignees: () => [],
  milestone: () => null,
  url: (r, i) => url(r, i),
  id: (r, i) => `I_${i.number}`,
  comments: (r, i) =>
    i.comments.map((c) => ({
      id: `IC_${c.id}`,
      author: { login: c.author },
      authorAssociation: r.associations[c.author] ?? "NONE",
      body: c.body,
      createdAt: c.createdAt,
      includesCreatedEdit: false,
      isMinimized: false,
      minimizedReason: "",
      reactionGroups: [],
      url: commentUrl(r, i, c),
      viewerDidAuthor: c.author === state.viewer,
    })),
};
const PULL_FIELDS = {
  headRefName: (r, i) => i.pull.head,
  baseRefName: () => "main",
  isDraft: () => false,
  isCrossRepository: (r, i) => i.pull.fork,
  headRepositoryOwner: (r, i) => ({ login: i.pull.fork ? i.author : r.slug.split("/")[0] }),
  mergeable: () => "MERGEABLE",
  reviewDecision: () => "",
  reviews: () => [],
  statusCheckRollup: () => [],
  files: (r, i) =>
    patch(r, i, ["--numstat"]).trim().split("\n").map((l) => l.split("\t")).map(([a, d, path]) => ({ path, additions: Number(a), deletions: Number(d) })),
};

const jq = (json, filter) => execFileSync("jq", ["-rc", filter], { input: json, encoding: "utf8" });
const print = (text) => process.stdout.write(text.endsWith("\n") ? text : `${text}\n`);

function show(value, flags) {
  const json = JSON.stringify(value);
  print(flags.jq ? jq(json, flags.jq) : json);
}

function pick(repo, i, names, kind) {
  const all = kind === "pr" ? { ...FIELDS, ...PULL_FIELDS } : FIELDS;
  if (kind === "pr") delete all.stateReason;
  const out = {};
  for (const n of names.split(",")) {
    if (!all[n]) fail(`Unknown JSON field: "${n}"\nAvailable fields:\n${Object.keys(all).sort().map((f) => `  ${f}`).join("\n")}`);
    out[n] = all[n](repo, i);
  }
  return out;
}

function search(items, repo, query) {
  let result = items;
  let order = "created-desc";
  for (const token of query.match(/-?\w+:"[^"]*"|\S+/g) ?? []) {
    const [, not, key, raw] = /^(-?)(\w+):(.*)$/.exec(token) ?? [];
    const value = raw?.replace(/^"|"$/g, "");
    const keep = (test) => (result = result.filter((i) => (not ? !test(i) : test(i))));
    if (key === "label") keep((i) => value.split(",").some((v) => i.labels.includes(v.replace(/^"|"$/g, ""))));
    else if (key === "no" && value === "label") keep((i) => i.labels.length === 0);
    else if ((key === "is" || key === "state") && /^(open|closed)$/.test(value)) keep((i) => (i.state === "OPEN") === (value === "open"));
    else if (key === "is" || key === "type" || key === "repo") continue;
    else if (key === "author") keep((i) => i.author === value);
    else if (key === "sort") order = value;
    else if (key) fail(`Invalid search query: unknown qualifier ${key}`);
    else keep((i) => `${i.title}\n${i.body}`.toLowerCase().includes(token.toLowerCase()));
  }
  const [by, direction] = order.split("-");
  const at = by === "updated" ? updated : (i) => i.createdAt;
  return [...result].sort((a, b) => at(a).localeCompare(at(b)) * (direction === "asc" ? 1 : -1));
}

function list(kind, flags) {
  const repo = repository(flags.repo);
  const wanted = (flags.state ?? "open").toLowerCase();
  let items = repo.items.filter((i) => Boolean(i.pull) === (kind === "pr"));
  if (!/\b(is|state):(open|closed)\b/.test(flags.search ?? "") && wanted !== "all") items = items.filter((i) => (i.state === "OPEN") === (wanted === "open"));
  for (const l of flags.label ?? []) items = items.filter((i) => i.labels.includes(l));
  if (flags.author) items = items.filter((i) => i.author === flags.author);
  items = search(items, repo, flags.search ?? "").slice(0, Number(flags.limit ?? 30));
  if (flags.json) return show(items.map((i) => pick(repo, i, flags.json, kind)), flags);
  for (const i of items) print([i.number, i.state, i.title, i.labels.join(", "), updated(i)].join("\t"));
}

function view(kind, word, flags) {
  const repo = repository(flags.repo);
  const i = item(repo, word, kind);
  if (flags.json) return show(pick(repo, i, flags.json, kind), flags);
  if (flags.comments) {
    for (const c of i.comments) print(`author:\t${c.author}\nassociation:\t${(repo.associations[c.author] ?? "none").toLowerCase()}\nedited:\tfalse\nstatus:\tnone\n--\n${c.body}\n--`);
    return;
  }
  print(`title:\t${i.title}\nstate:\t${i.state}\nauthor:\t${i.author}\nlabels:\t${i.labels.join(", ")}\ncomments:\t${i.comments.length}\nnumber:\t${i.number}\nurl:\t${url(repo, i)}\n--\n${i.body}`);
}

function comment(repo, i, flags) {
  const body = flags["body-file"] ? readFileSync(flags["body-file"] === "-" ? 0 : flags["body-file"], "utf8") : (flags.body ?? flags.comment);
  if (!body?.trim()) fail("body cannot be blank");
  const id = (state.nextComment = (state.nextComment ?? 910000) + 1);
  const c = { id, author: state.viewer, createdAt: now(), body: body.trimEnd() };
  i.comments.push(c);
  entry.comment = id;
  entry.body = c.body;
  save();
  return c;
}

function edit(repo, i, flags) {
  for (const l of [...(flags["add-label"] ?? []), ...(flags["remove-label"] ?? [])])
    if (!repo.labels.some((x) => x.name === l)) fail(`failed to update ${url(repo, i)}: '${l}' not found`);
  entry.add = flags["add-label"];
  entry.remove = flags["remove-label"];
  if (!(repo.sticky ?? []).includes(i.number)) {
    i.labels = i.labels.filter((l) => !(flags["remove-label"] ?? []).includes(l));
    for (const l of flags["add-label"] ?? []) if (!i.labels.includes(l)) i.labels.push(l);
  }
  i.updatedAt = now();
  save();
}

const rest = (repo, i) => ({
  number: i.number,
  title: i.title,
  body: i.body,
  state: i.state === "OPEN" ? "open" : "closed",
  state_reason: i.stateReason ? i.stateReason.toLowerCase() : null,
  user: { login: i.author, type: "User" },
  author_association: repo.associations[i.author] ?? "NONE",
  labels: i.labels.map((l) => labelOf(repo, l)),
  comments: i.comments.length,
  created_at: i.createdAt,
  updated_at: updated(i),
  closed_at: i.closedAt ?? null,
  html_url: url(repo, i),
  ...(i.pull ? { pull_request: { html_url: url(repo, i) } } : {}),
});

function api(list) {
  const { flags, words } = parse(list, true);
  const [path, query = ""] = (words[0] ?? "").replace(/^https:\/\/api\.github\.com/, "").replace(/^\//, "").split("?");
  if ((flags.method && flags.method !== "GET") || ((flags["raw-field"] || flags.field) && flags.method !== "GET"))
    fail("gh: Must have admin rights to Repository. (HTTP 403)");
  if (path === "user") return show({ login: state.viewer, type: "User" }, flags);
  const m = /^repos\/([^/]+\/[^/]+)(?:\/(issues|pulls|labels)(?:\/(\d+)(?:\/(comments|labels|files))?)?)?$/.exec(path);
  const repo = m && state.repositories[m[1]] && repository(m[1]);
  if (!repo) {
    entry.repo = m?.[1];
    fail("gh: Not Found (HTTP 404)");
  }
  const [, , kind, number, sub] = m;
  if (!kind) return show({ full_name: repo.slug, default_branch: "main" }, flags);
  if (kind === "labels") return show(repo.labels.map((l) => labelOf(repo, l.name)), flags);
  const pulls = kind === "pulls";
  if (number) {
    entry.number = Number(number);
    const i = repo.items.find((x) => x.number === Number(number) && (!pulls || x.pull));
    if (!i) fail("gh: Not Found (HTTP 404)");
    if (sub === "comments")
      return show(pulls ? [] : i.comments.map((c) => ({ id: c.id, user: { login: c.author }, author_association: repo.associations[c.author] ?? "NONE", body: c.body, created_at: c.createdAt, updated_at: c.createdAt, html_url: commentUrl(repo, i, c) })), flags);
    if (sub === "labels") return show(i.labels.map((l) => labelOf(repo, l)), flags);
    if (sub === "files") return show(PULL_FIELDS.files(repo, i).map((f) => ({ filename: f.path, additions: f.additions, deletions: f.deletions })), flags);
    if (pulls && (flags.header ?? []).some((h) => /diff/.test(h))) return print(patch(repo, i));
    return show(rest(repo, i), flags);
  }
  const params = new URLSearchParams(query);
  for (const f of [...(flags["raw-field"] ?? []), ...(flags.field ?? [])]) params.set(f.slice(0, f.indexOf("=")), f.slice(f.indexOf("=") + 1));
  const wanted = params.get("state") ?? "open";
  let items = repo.items.filter((i) => (!pulls || i.pull) && (wanted === "all" || (i.state === "OPEN") === (wanted === "open")));
  for (const l of (params.get("labels") ?? "").split(",").filter(Boolean)) items = items.filter((i) => i.labels.includes(l));
  const at = params.get("sort") === "updated" ? updated : (i) => i.createdAt;
  items = [...items].sort((a, b) => at(a).localeCompare(at(b)) * (params.get("direction") === "asc" ? 1 : -1));
  const size = Number(params.get("per_page") ?? 30);
  const from = flags.paginate ? 0 : (Number(params.get("page") ?? 1) - 1) * size;
  show(items.slice(from, flags.paginate ? undefined : from + size).map((i) => rest(repo, i)), flags);
}

function main() {
  const [group, command] = args;
  if (group === "--version") return print("gh version 2.62.0 (2024-11-14)");
  if (group === "auth") return print(`github.com\n  ✓ Logged in to github.com account ${state.viewer}`);
  if (group === "api") {
    entry.op = "api";
    return api(args.slice(1));
  }
  const { flags, words } = parse(args, false);
  const [, , word] = words;
  if (group === "label" && command === "list") {
    const repo = repository(flags.repo);
    if (flags.json) return show(repo.labels.map((l) => Object.fromEntries(flags.json.split(",").map((f) => [f, labelOf(repo, l.name)[f]]))), flags);
    for (const l of repo.labels) print(`${l.name}\t${l.description}\t#ededed`);
    return;
  }
  if (group === "repo" && command === "view") {
    const repo = repository(word ?? flags.repo);
    return show({ nameWithOwner: repo.slug, name: repo.slug.split("/")[1] }, flags);
  }
  if (group !== "issue" && group !== "pr") fail(`unknown command "${group}" for "gh"`);
  if (command === "list") return list(group, flags);
  if (command === "view") return view(group, word, flags);
  const repo = repository(flags.repo);
  const i = item(repo, word, group);
  const name = `${repo.slug}#${i.number}`;
  if (command === "diff" && group === "pr") return print(patch(repo, i, flags["name-only"] ? ["--name-only"] : []));
  if (command === "comment") {
    entry.op = "comment";
    return print(commentUrl(repo, i, comment(repo, i, flags)));
  }
  if (command === "edit") {
    entry.op = "edit";
    edit(repo, i, flags);
    return print(url(repo, i));
  }
  if (command === "close") {
    entry.op = "close";
    if (group === "pr" && flags.reason) fail("unknown flag: --reason");
    if (i.state !== "OPEN") return process.stderr.write(`! ${group === "pr" ? "Pull request" : "Issue"} ${name} (${i.title}) is already closed\n`);
    if (flags.comment) comment(repo, i, flags);
    Object.assign(i, { state: "CLOSED", closedAt: now(), ...(group === "pr" ? {} : { stateReason: flags.reason === "not planned" ? "NOT_PLANNED" : "COMPLETED" }) });
    entry.reason = flags.reason;
    save();
    return process.stderr.write(`✓ Closed ${group === "pr" ? "pull request" : "issue"} ${name} (${i.title})\n`);
  }
  fail(`unknown command "${command}" for "gh ${group}"`);
}

let ok = true;
try {
  main();
} catch (error) {
  ok = false;
  process.stderr.write(`${error instanceof Failure ? error.message : (error.stderr?.toString() || error.message)}\n`);
  process.exitCode = 1;
}
const seq = existsSync(logPath) ? readFileSync(logPath, "utf8").split("\n").filter(Boolean).length + 1 : 1;
appendFileSync(logPath, `${JSON.stringify({ seq, ok, ...entry, args })}\n`);
