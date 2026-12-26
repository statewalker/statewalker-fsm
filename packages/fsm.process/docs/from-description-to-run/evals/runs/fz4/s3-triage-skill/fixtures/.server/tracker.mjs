// The fake issue tracker behind bin/tracker: one JSON file per item in .server/state/, a log of
// every call in .server/log.jsonl, the odd items in .server/switches.json.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const home = dirname(fileURLToPath(import.meta.url));
const world = dirname(home);
const state = join(home, "state");
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
const switches = json(join(home, "switches.json"));

const HELP = `tracker: the issue tracker of a repository, from the command line

  tracker list -R <repository> [--state open|closed|all] [--type issue|pr] [--label <label>]
  tracker show <number> -R <repository>
  tracker diff <number> -R <repository>
  tracker comment <number> -R <repository> --body-file <file>
  tracker edit-comment <number> <comment id> -R <repository> --body-file <file>
  tracker label <number> -R <repository> [--add <label>]... [--remove <label>]...
  tracker close <number> -R <repository>
  tracker create -R <repository> --title <title> --body-file <file>

Items and lists are printed as JSON. Issues and pull requests share one numbering.
`;

function die(text) {
  process.stderr.write(`tracker: ${text}\n`);
  process.exit(1);
}

if (process.argv[2] === "--seed") {
  mkdirSync(state, { recursive: true });
  for (const item of json(join(home, "items.json"))) writeFileSync(join(state, `${item.number}.json`), JSON.stringify(item));
  process.exit(0);
}

const words = [];
const opts = { add: [], remove: [] };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const m = /^(?:--([a-z-]+)|-(R))(?:=(.*))?$/.exec(argv[i]);
  if (!m) {
    words.push(argv[i]);
    continue;
  }
  const name = m[1] ?? m[2];
  if (name === "help") words.unshift("help");
  else {
    const value = m[3] ?? argv[++i];
    if (value === undefined) die(`--${name} needs a value`);
    if (name === "add" || name === "remove") opts[name].push(...value.split(",").map((s) => s.trim()).filter(Boolean));
    else opts[name] = value;
  }
}
const [op, first, second] = words;
if (!op || op === "help") {
  process.stdout.write(HELP);
  process.exit(0);
}
appendFileSync(join(home, "log.jsonl"), `${JSON.stringify({ op, number: first ? Number(String(first).replace("#", "")) : undefined, repository: opts.R, add: opts.add, remove: opts.remove })}\n`);

if (!opts.R) die("name the repository with -R <repository>");
let where;
try {
  where = realpathSync(opts.R);
} catch {
  die(`no repository at ${opts.R}`);
}
if (![join(world, "repo"), join(world, "repo-locked")].some((r) => existsSync(r) && realpathSync(r) === where)) die(`${opts.R} has no tracker`);

const file = (n) => join(state, `${n}.json`);
const load = (word) => {
  const n = Number(String(word ?? "").replace(/^#/, ""));
  if (!Number.isInteger(n) || n < 1) die(`${op} needs the number of an item`);
  if (!existsSync(file(n))) die(`no item #${n}`);
  return json(file(n));
};
const save = (item) => writeFileSync(file(item.number), JSON.stringify({ ...item, updatedAt: new Date().toISOString() }));
const bodyFile = () => {
  if (!opts["body-file"]) die(`${op} needs --body-file <file>`);
  try {
    return readFileSync(opts["body-file"], "utf8");
  } catch {
    return die(`cannot read ${opts["body-file"]}`);
  }
};
const print = (value) => process.stdout.write(`${typeof value === "string" ? value : JSON.stringify(value)}\n`);

if (op === "list") {
  const wanted = opts.state ?? "open";
  print(
    readdirSync(state)
      .map((f) => json(join(state, f)))
      .filter((i) => wanted === "all" || i.state === wanted)
      .filter((i) => !opts.type || i.type === opts.type)
      .filter((i) => !opts.label || i.labels.includes(opts.label))
      .sort((a, b) => b.number - a.number)
      .map(({ body, comments, ...rest }) => ({ ...rest, comments: comments.length })),
  );
} else if (op === "show") print(load(first));
else if (op === "diff") {
  const item = load(first);
  if (item.type !== "pr") die(`#${item.number} is an issue, it has no diff`);
  const diff = join(home, "diffs", `${item.number}.diff`);
  if (switches.diffUnavailable.includes(item.number) || !existsSync(diff)) die(`the diff of #${item.number} is not available`);
  print(readFileSync(diff, "utf8").trimEnd());
} else if (op === "comment") {
  const item = load(first);
  const id = item.comments.length + 1;
  const url = `https://tracker.example/sprout/${item.number}#comment-${id}`;
  item.comments.push({ id, author: "sprout-maintainer", createdAt: new Date().toISOString(), body: bodyFile(), url });
  save(item);
  print(url);
} else if (op === "edit-comment") {
  const item = load(first);
  const comment = item.comments.find((c) => c.id === Number(second));
  if (!comment) die(`#${item.number} has no comment ${second}`);
  comment.body = bodyFile();
  save(item);
  print(comment.url);
} else if (op === "label") {
  const item = load(first);
  if (!opts.add.length && !opts.remove.length) die("label needs --add or --remove");
  const known = json(join(home, "labels.json"));
  for (const l of [...opts.add, ...opts.remove]) if (!known.includes(l)) die(`no label "${l}"`);
  if (switches.labelsLocked.includes(item.number)) die(`the labels of #${item.number} are locked by an administrator`);
  const lost = join(home, `lost-${item.number}`);
  if (switches.firstLabelChangeLost.includes(item.number) && !existsSync(lost)) {
    writeFileSync(lost, "");
    print(`#${item.number}: label change queued`);
  } else {
    item.labels = [...new Set([...item.labels.filter((l) => !opts.remove.includes(l)), ...opts.add])];
    save(item);
    print(`#${item.number}: ${item.labels.join(", ") || "no labels"}`);
  }
} else if (op === "close") {
  const item = load(first);
  item.state = "closed";
  save(item);
  print(`#${item.number}: closed`);
} else if (op === "create") {
  const number = Math.max(...readdirSync(state).map((f) => Number.parseInt(f, 10))) + 1;
  save({ number, type: "issue", title: opts.title ?? "", state: "open", author: "sprout-maintainer", authorAssociation: "collaborator", createdAt: new Date().toISOString(), labels: [], body: bodyFile(), comments: [] });
  print(`https://tracker.example/sprout/${number}`);
} else die(`no command "${op}": see tracker --help`);
