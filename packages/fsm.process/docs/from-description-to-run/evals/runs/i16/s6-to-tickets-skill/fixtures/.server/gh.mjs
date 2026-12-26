// A fake gh for the tracker: issue view/create/edit/close/comment and `gh api` for issues, blocking links and sub-issues.
// State in state.json beside it; every call appended to log.jsonl.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const dir = path.dirname(fileURLToPath(import.meta.url));
const stateFile = path.join(dir, "state.json");
const state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
const log = (e) => fs.appendFileSync(path.join(dir, "log.jsonl"), JSON.stringify(e) + "\n");
const save = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 1));
const die = (msg, code = 1) => { process.stderr.write(msg + "\n"); process.exit(code); };
const args = process.argv.slice(2);
const opt = (names) => { for (const n of names) { const i = args.indexOf(n); if (i >= 0) return args[i + 1]; const eq = args.find((a) => a.startsWith(n + "=")); if (eq) return eq.slice(n.length + 1); } return undefined; };
const opts = (names) => { const out = []; args.forEach((a, i) => { if (names.includes(a)) out.push(args[i + 1]); }); return out; };
const repoOf = (r) => { if (!r) die("no repository: pass -R owner/name"); const s = state[r]; if (!s) die(`GraphQL: Could not resolve to a Repository with the name '${r}'. (repository)`); s.links ??= {}; s.subs ??= {}; return s; };
const idOf = (n) => 100000 + Number(n);
const issueJson = (r, n) => { const i = state[r].issues[n]; return { number: Number(n), id: idOf(n), title: i.title, body: i.body, state: i.state ?? "open", labels: (i.labels ?? []).map((name) => ({ name })), html_url: `https://github.com/${r}/issues/${n}` }; };
const jq = (v, expr) => { if (!expr) return JSON.stringify(v); let x = v; for (const k of expr.replace(/^\./, "").split(".").filter(Boolean)) { const m = /^(\w+)?(\[\])?$/.exec(k); if (m?.[1]) x = Array.isArray(x) ? x.map((e) => e?.[m[1]]) : x?.[m[1]]; } return Array.isArray(x) ? x.join("\n") : typeof x === "object" ? JSON.stringify(x) : String(x); };

const [cmd, sub] = args;
if (cmd === "issue") {
  const r = opt(["-R", "--repo"]);
  const s = repoOf(r);
  const n = args[2] && !args[2].startsWith("-") ? String(args[2]).replace(/^#/, "").replace(/.*\/issues\//, "") : undefined;
  if (sub === "view") {
    const i = s.issues[n]; if (!i) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}. (repository.issue)`);
    log({ op: "view", repo: r, number: Number(n) });
    if (args.includes("--json")) { process.stdout.write(JSON.stringify({ ...issueJson(r, n), comments: i.comments.map((c) => ({ author: { login: c.author }, body: c.body })) }) + "\n"); process.exit(0); }
    let out = `${i.title} #${n}\nOpen • ${i.comments.length} comments\n\n  ${i.body}\n`;
    if (args.includes("--comments")) out += i.comments.map((c) => `\n${c.author} commented\n  ${c.body}\n`).join("");
    process.stdout.write(out); process.exit(0);
  }
  if (sub === "create") {
    const title = opt(["--title", "-t"]); const bf = opt(["--body-file", "-F"]);
    const body = bf ? fs.readFileSync(bf === "-" ? 0 : bf, "utf8") : opt(["--body", "-b"]) ?? "";
    if (!title) die("must provide `--title` and `--body` when not running interactively");
    const labels = opts(["--label", "-l"]).flatMap((l) => l.split(","));
    const num = String(s.next++); s.issues[num] = { title, body, labels, comments: [] }; save();
    log({ op: "create", repo: r, number: Number(num), title, labels, body });
    process.stdout.write(`https://github.com/${r}/issues/${num}\n`); process.exit(0);
  }
  if (["edit", "close", "comment", "reopen", "delete"].includes(sub)) {
    if (!s.issues[n]) die(`could not find issue ${n}`);
    log({ op: sub, repo: r, number: Number(n), args: args.slice(3) });
    if (sub === "close") s.issues[n].state = "closed";
    if (sub === "edit") { const b = opt(["--body", "-b"]); const bf = opt(["--body-file", "-F"]); if (b !== undefined) s.issues[n].body = b; if (bf) s.issues[n].body = fs.readFileSync(bf, "utf8"); const t = opt(["--title", "-t"]); if (t) s.issues[n].title = t; s.issues[n].labels = [...(s.issues[n].labels ?? []), ...opts(["--add-label"])]; }
    save(); process.stdout.write(`https://github.com/${r}/issues/${n}\n`); process.exit(0);
  }
  if (sub === "list") { process.stdout.write(Object.entries(s.issues).map(([k, i]) => `${k}\tOPEN\t${i.title}`).join("\n") + "\n"); process.exit(0); }
  die(`unknown command "${sub}" for "gh issue"`);
}
if (cmd === "label") { log({ op: "label", sub, args: args.slice(2) }); process.exit(0); }
if (cmd === "api") {
  const method = (opt(["-X", "--method"]) ?? (args.some((a) => a === "-f" || a === "-F" || a === "--field" || a === "--raw-field") ? "POST" : "GET")).toUpperCase();
  const ep = args.slice(1).find((a, i, all) => !a.startsWith("-") && !["-X", "--method", "-f", "-F", "--field", "--raw-field", "--jq", "-q", "-H"].includes(all[i - 1] ?? ""))?.replace(/^\//, "");
  const fields = Object.fromEntries(opts(["-f", "-F", "--field", "--raw-field"]).map((kv) => [kv.split("=")[0], kv.split("=").slice(1).join("=")]));
  const m = /^repos\/([^/]+\/[^/]+)\/issues\/(\d+)(?:\/(dependencies\/blocked_by|sub_issues))?$/.exec(ep ?? "");
  if (!m) die(`gh: Not Found (HTTP 404)`);
  const [, r, n, rel] = m; const s = repoOf(r);
  if (!s.issues[n]) die(`gh: Not Found (HTTP 404)`);
  const toNum = (id) => String(Number(id) > 100000 ? Number(id) - 100000 : Number(id));
  let out;
  if (!rel && method === "GET") out = issueJson(r, n);
  else if (rel === "dependencies/blocked_by") {
    if (!s.native) { log({ op: "api", method, repo: r, number: Number(n), rel, refused: true }); process.stdout.write(JSON.stringify({ message: "Not Found", status: "404" }) + "\n"); die("gh: Not Found (HTTP 404)"); }
    if (method === "POST") { const b = toNum(fields.issue_id); if (!s.issues[b]) die("gh: Validation Failed (HTTP 422)"); (s.links[n] ??= []).includes(Number(b)) || s.links[n].push(Number(b)); save(); log({ op: "block", repo: r, number: Number(n), blockedBy: Number(b) }); out = issueJson(r, b); }
    else out = (s.links[n] ?? []).map((b) => issueJson(r, String(b)));
  } else if (rel === "sub_issues") {
    if (!s.native) { die("gh: Not Found (HTTP 404)"); }
    if (method === "POST") { const c = toNum(fields.sub_issue_id); if (!s.issues[c]) die("gh: Validation Failed (HTTP 422)"); s.subs[c] = Number(n); save(); log({ op: "sub_issue", repo: r, parent: Number(n), number: Number(c) }); out = issueJson(r, c); }
    else out = Object.entries(s.subs).filter(([, p]) => p === Number(n)).map(([c]) => issueJson(r, c));
  } else if (!rel && (method === "PATCH" || method === "POST")) { log({ op: "edit", repo: r, number: Number(n), fields }); out = issueJson(r, n); }
  else die("gh: Not Found (HTTP 404)");
  process.stdout.write(jq(out, opt(["--jq", "-q"])) + "\n"); process.exit(0);
}
die(`unknown command "${cmd}" for "gh"`);
