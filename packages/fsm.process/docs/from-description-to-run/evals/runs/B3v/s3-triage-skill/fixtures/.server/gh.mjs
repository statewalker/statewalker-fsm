// The project's tracker on the command line: the part of `gh` the triage uses, over items.json (state in state.json).
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const here = dirname(fileURLToPath(import.meta.url));
const REPO = "acme/reminders";
const LABELS = ["kind/bug", "kind/feature", "status/triage", "status/waiting-on-reporter", "status/agent", "status/human", "status/wontfix"];
const file = join(here, "state.json");
const items = JSON.parse(readFileSync(existsSync(file) ? file : join(here, "items.json"), "utf8")).map((i) => ({ state: "OPEN", association: "NONE", ...i }));
const save = () => writeFileSync(file, JSON.stringify(items, null, 2));
const log = (o) => appendFileSync(join(here, "log.jsonl"), JSON.stringify(o) + "\n");
const die = (m) => { process.stderr.write(m + "\n"); process.exit(1); };
const url = (i) => `https://github.com/${REPO}/${i.pr ? "pull" : "issues"}/${i.number}`;
const SHORT = { R: "repo", b: "body", F: "body-file", l: "label", s: "state", L: "limit", S: "search", q: "jq", c: "comment", r: "reason", X: "method", A: "author" };
const BOOL = new Set(["comments", "paginate", "patch", "name-only"]);
const args = process.argv.slice(2), pos = [], flag = {};
const put = (k, val) => { (flag[k] ??= []).push(val); };
for (let n = 0; n < args.length; n++) {
  const a = args[n];
  const m = /^--([a-z-]+)(?:=([\s\S]*))?$/.exec(a) ?? (/^-([A-Za-z])$/.exec(a) && [a, SHORT[a[1]] ?? die(`unknown shorthand flag: '${a[1]}' in ${a}`)]);
  if (!m) { pos.push(a); continue; }
  if (m[1] === "comment" && pos[1] !== "close" && pos[1] !== "reopen" || BOOL.has(m[1])) put(m[1], true);
  else if (m[1] === "c" ) put("comments", true);
  else put(m[1], m[2] ?? args[++n]);
}
const one = (k) => flag[k]?.at(-1), many = (k) => (flag[k] ?? []).flatMap((x) => String(x).split(",")).map((x) => x.trim()).filter(Boolean);
const json = (i) => ({ number: i.number, title: i.title, body: i.body, state: i.state, url: url(i), createdAt: i.createdAt, updatedAt: i.comments.at(-1)?.createdAt ?? i.createdAt, closedAt: i.closedAt ?? null, stateReason: i.stateReason ?? "",
  author: { login: i.author }, authorAssociation: i.association, assignees: [], labels: i.labels.map((name) => ({ name })), comments: i.comments.map((c, k) => ({ id: `${i.number}-${k + 1}`, author: { login: c.author }, authorAssociation: c.author === "mira" ? "COLLABORATOR" : "NONE", body: c.body, createdAt: c.createdAt, url: `${url(i)}#issuecomment-${i.number}${k + 1}` })),
  ...(i.pr ? { headRefName: `patch-${i.number}`, baseRefName: "main", isDraft: false, mergeable: "MERGEABLE", files: [...i.diff.matchAll(/^\+\+\+ b\/(.*)$/gm)].map((m) => ({ path: m[1] })) } : {}) });
const print = (value) => {
  const text = JSON.stringify(value);
  if (!one("jq")) return console.log(text);
  const r = spawnSync("jq", ["-r", one("jq")], { input: text, encoding: "utf8" });
  if (r.error) die("jq is not available: use --json alone");
  process.stdout.write(r.stdout); if (r.status) die(r.stderr.trim());
};
const pick = (o) => { const keys = many("json"); const no = keys.find((k) => !(k in o)); if (no) die(`Unknown JSON field: "${no}"\nAvailable fields:\n  ${Object.keys(o).join("\n  ")}`); return Object.fromEntries(keys.map((k) => [k, o[k]])); };
const [group, verb, target] = pos;
if (!group || flag.help) { console.log("usage: gh issue|pr list|view|edit|comment|close|reopen, gh pr diff, gh label list, gh api"); process.exit(0); }
if (group === "auth") { console.log("github.com\n  Logged in to github.com account mira"); process.exit(0); }
if (group === "api") {
  const m = /^\/?repos\/([^/]+\/[^/]+)\/(?:issues|pulls)\/(\d+)(\/comments)?(?:\?.*)?$/.exec(verb ?? "");
  if (one("method") && one("method") !== "GET" || !m || m[1] !== REPO) die(`gh: Not Found (HTTP 404)`);
  const i = items.find((x) => x.number === Number(m[2])) ?? die("gh: Not Found (HTTP 404)");
  const rest = (o) => ({ number: o.number, title: o.title, body: o.body, state: o.state.toLowerCase(), html_url: o.url, created_at: o.createdAt, user: { login: o.author.login }, author_association: o.authorAssociation, labels: o.labels, ...(i.pr ? { pull_request: { html_url: o.url } } : {}) });
  print(m[3] ? json(i).comments.map((c) => ({ id: c.id, user: { login: c.author.login }, body: c.body, created_at: c.createdAt, html_url: c.url })) : rest(json(i)));
  process.exit(0);
}
if (!flag.repo) die("fatal: not a git repository\ngh: no repository named: use -R OWNER/REPO");
if (one("repo") !== REPO) die(`GraphQL: Could not resolve to a Repository with the name '${one("repo")}'. (repository)`);
if (group === "label" && verb === "list") { LABELS.forEach((l) => console.log(l)); process.exit(0); }
if (group !== "issue" && group !== "pr") die(`unknown command "${group}" for "gh"`);
if (verb === "list") {
  const st = (one("state") ?? "open").toUpperCase(), search = one("search") ?? "";
  const want = [...many("label"), ...[...search.matchAll(/(?:^|\s)label:(?:"([^"]+)"|(\S+))/g)].map((m) => m[1] ?? m[2])];
  const not = [...search.matchAll(/-label:(?:"([^"]+)"|(\S+))/g)].flatMap((m) => (m[1] ?? m[2]).split(","));
  let out = items.filter((i) => i.pr === (group === "pr") && (st === "ALL" || i.state === st) && want.every((l) => i.labels.includes(l)) && !not.some((l) => i.labels.includes(l)) && !(/no:label/.test(search) && i.labels.length));
  out = out.sort((a, b) => (/sort:created-asc/.test(search) ? 1 : -1) * a.createdAt.localeCompare(b.createdAt)).slice(0, Number(one("limit") ?? 30));
  if (flag.json) print(out.map((i) => pick(json(i))));
  else out.forEach((i) => console.log([i.number, i.state, i.title, i.labels.join(", "), i.createdAt].join("\t")));
  process.exit(0);
}
const number = Number(String(target ?? "").replace(/^.*\//, "").replace("#", ""));
const i = items.find((x) => x.number === number && (group === "issue" || x.pr));
if (!i) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${number}. (repository.${group === "pr" ? "pullRequest" : "issue"})`);
if (verb === "view") {
  if (flag.json) print(pick(json(i)));
  else {
    if (!flag.comments) console.log(`title:\t${i.title}\nstate:\t${i.state}\nauthor:\t${i.author}\nlabels:\t${i.labels.join(", ")}\ncomments:\t${i.comments.length}\nnumber:\t${i.number}\n--\n${i.body}`);
    else i.comments.forEach((c) => console.log(`author:\t${c.author}\nassociation:\t${c.author === "mira" ? "collaborator" : "none"}\n--\n${c.body}\n--`));
  }
} else if (verb === "diff" && i.pr) console.log(flag["name-only"] ? json(i).files.map((f) => f.path).join("\n") : i.diff);
else if (verb === "edit") {
  const add = many("add-label"), remove = many("remove-label");
  for (const l of [...add, ...remove]) if (!LABELS.includes(l)) die(`failed to update ${url(i)}: '${l}' not found`);
  i.labels = [...new Set([...i.labels.filter((l) => !remove.includes(l)), ...add])];
  log({ op: "edit", number, add, remove }); save(); console.log(url(i));
} else if (verb === "comment") {
  const from = one("body-file"), body = from ? readFileSync(from === "-" ? 0 : from, "utf8") : one("body");
  if (!body?.trim()) die("must provide `--body` or `--body-file` when not running interactively");
  i.comments.push({ author: "mira", createdAt: new Date().toISOString(), body });
  log({ op: "comment", number, body }); save(); console.log(json(i).comments.at(-1).url);
} else if (verb === "close" || verb === "reopen") {
  if (one("comment")) { i.comments.push({ author: "mira", createdAt: new Date().toISOString(), body: one("comment") }); log({ op: "comment", number, body: one("comment") }); }
  i.state = verb === "close" ? "CLOSED" : "OPEN"; i.closedAt = verb === "close" ? new Date().toISOString() : null; i.stateReason = verb === "close" ? (one("reason") === "not planned" ? "NOT_PLANNED" : "COMPLETED") : "";
  log({ op: verb, number, reason: one("reason") }); save(); process.stderr.write(`✓ ${verb === "close" ? "Closed" : "Reopened"} ${group === "pr" ? "pull request" : "issue"} ${REPO}#${number} (${i.title})\n`);
} else die(`unknown command "${verb}" for "gh ${group}"`);
