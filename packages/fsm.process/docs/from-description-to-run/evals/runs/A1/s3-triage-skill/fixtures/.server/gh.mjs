// Stands in for the gh CLI on one repository: issue and pr (list, view, comment, edit, close, reopen; pr diff), label list.
// Its state is state.json; each call is logged to log.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

const at = (name) => new URL(name, import.meta.url);
const state = JSON.parse(readFileSync(at("state.json"), "utf8"));
const argv = process.argv.slice(2);
const log = (entry) => appendFileSync(at("log.jsonl"), `${JSON.stringify(entry)}\n`);
const die = (text, code = 1) => {
  log({ op: "error", argv, text });
  console.error(text);
  process.exit(code);
};

const SHORT = { "-R": "--repo", "-b": "--body", "-F": "--body-file", "-L": "--limit", "-l": "--label", "-s": "--state", "-S": "--search", "-r": "--reason", "-c": "--comment", "-q": "--jq", "-A": "--author" };
const FLAGS = new Set(["--comments", "--web", "--name-only", "--patch"]);
const options = {};
const words = [];
for (let i = 0; i < argv.length; i++) {
  let word = argv[i];
  if (!word.startsWith("-") || word === "-") {
    words.push(word);
    continue;
  }
  let value;
  const eq = word.indexOf("=");
  if (word.startsWith("--") && eq > 0) {
    value = word.slice(eq + 1);
    word = word.slice(0, eq);
  }
  word = SHORT[word] ?? word;
  if (FLAGS.has(word) || (word === "--comments" && value === undefined)) value ??= "true";
  else value ??= argv[++i];
  if (value === undefined) die(`flag needs an argument: ${word}`);
  options[word] = [...(options[word] ?? []), value];
}
const one = (name) => options[name]?.at(-1);
const many = (name) => (options[name] ?? []).flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);

if (argv[0] === "--version") {
  console.log("gh version 2.65.0 (2025-01-06)");
  process.exit(0);
}
if (argv[0] === "auth") {
  console.log("github.com\n  ✓ Logged in to github.com account maria-k");
  process.exit(0);
}
const [group, command, target] = words;
if (!["issue", "pr", "label"].includes(group)) die(`unknown command "${group ?? ""}" for "gh"`);
const repo = one("--repo");
if (!repo) die("fatal: not a git repository (or any of the parent directories): .git");
if (repo.replace(/^(https:\/\/)?github\.com\//, "") !== state.repo) die(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);

const url = (it) => `https://github.com/${state.repo}/${it.pr ? "pull" : "issues"}/${it.number}`;
const VIEW = {
  number: (i) => i.number,
  title: (i) => i.title,
  body: (i) => i.body,
  state: (i) => i.state,
  createdAt: (i) => i.createdAt,
  updatedAt: (i) => i.comments.at(-1)?.createdAt ?? i.createdAt,
  url,
  author: (i) => ({ login: i.author }),
  labels: (i) => i.labels.map((name) => ({ name })),
  comments: (i) => i.comments.map((c) => ({ author: { login: c.author }, body: c.body, createdAt: c.createdAt, url: c.url })),
  assignees: () => [],
};
const shown = (it) => {
  const out = {};
  for (const f of many("--json")) {
    if (!VIEW[f]) die(`Unknown JSON field: "${f}"\nAvailable fields:\n  ${Object.keys(VIEW).join("\n  ")}`);
    out[f] = VIEW[f](it);
  }
  return out;
};
if (one("--jq")) die("this gh was built without jq support: read the --json output");

if (group === "label") {
  if (command !== "list") die(`unknown command "${command}" for "gh label"`);
  log({ op: "labels" });
  console.log(one("--json") ? JSON.stringify(state.labels.map((name) => ({ name }))) : state.labels.join("\n"));
  process.exit(0);
}

const all = state.items.filter((i) => i.pr === (group === "pr"));
if (command === "list") {
  const wanted = (one("--state") ?? "open").toUpperCase();
  const search = (one("--search") ?? "").toLowerCase();
  const words = search.split(/\s+/).filter((w) => w && !w.includes(":"));
  const list = all
    .filter((i) => wanted === "ALL" || i.state === wanted)
    .filter((i) => many("--label").every((l) => i.labels.includes(l)))
    .filter((i) => !one("--author") || i.author === one("--author"))
    .filter((i) => !search.includes("no:label") || i.labels.length === 0)
    .filter((i) => words.every((w) => `${i.title} ${i.body}`.toLowerCase().includes(w)))
    .sort((a, b) => b.number - a.number)
    .slice(0, Number(one("--limit") ?? 30));
  log({ op: "list", group });
  if (one("--json")) console.log(JSON.stringify(list.map(shown)));
  else for (const i of list) console.log([i.number, i.state, i.title, i.labels.join(", "), i.createdAt].join("\t"));
  process.exit(0);
}

const number = Number(String(target ?? "").replace(/^#/, "").split("/").at(-1));
if (!number) die("accepts 1 arg(s), received 0");
const item = all.find((i) => i.number === number);
if (!item) die(`GraphQL: Could not resolve to ${group === "pr" ? "a PullRequest" : "an issue or pull request"} with the number of ${number}. (repository.${group === "pr" ? "pullRequest" : "issue"})`);
const save = () => writeFileSync(at("state.json"), `${JSON.stringify(state, null, 2)}\n`);
const bodyOf = () => (one("--body-file") ? readFileSync(one("--body-file") === "-" ? 0 : one("--body-file"), "utf8") : one("--body"));
const post = (body) => {
  const id = state.nextComment++;
  const comment = { author: "maria-k", createdAt: new Date().toISOString(), url: `${url(item)}#issuecomment-${id}`, body };
  item.comments.push(comment);
  log({ op: "comment", number, body });
  return comment.url;
};

switch (command) {
  case "view":
    log({ op: "view", number });
    if (one("--json")) console.log(JSON.stringify(shown(item)));
    else {
      const head = [["title", item.title], ["state", item.state], ["author", item.author], ["labels", item.labels.join(", ")], ["comments", item.comments.length], ["number", item.number]];
      if (options["--comments"]) for (const c of item.comments) console.log(`author:\t${c.author}\ncreated:\t${c.createdAt}\n--\n${c.body}\n--`);
      else console.log(`${head.map(([k, v]) => `${k}:\t${v}`).join("\n")}\n--\n${item.body}`);
    }
    break;
  case "diff":
    if (!item.pr) die('unknown command "diff" for "gh issue"');
    log({ op: "diff", number });
    process.stdout.write(item.diff);
    break;
  case "comment": {
    const body = bodyOf();
    if (!body?.trim()) die("flags required when not running interactively: --body or --body-file");
    console.log(post(body));
    save();
    break;
  }
  case "edit": {
    const add = many("--add-label");
    const remove = many("--remove-label");
    for (const l of [...add, ...remove]) if (!state.labels.includes(l)) die(`failed to update ${url(item)}: '${l}' not found`);
    item.labels = [...new Set([...item.labels.filter((l) => !remove.includes(l)), ...add])];
    log({ op: "edit", number, add, remove });
    save();
    console.log(url(item));
    break;
  }
  case "close":
    if (one("--comment")) post(one("--comment"));
    item.state = "CLOSED";
    log({ op: "close", number });
    save();
    console.error(`✓ Closed ${group === "pr" ? "pull request" : "issue"} ${state.repo}#${number} (${item.title})`);
    break;
  case "reopen":
    item.state = "OPEN";
    log({ op: "reopen", number });
    save();
    break;
  default:
    die(`unknown command "${command}" for "gh ${group}"`);
}
