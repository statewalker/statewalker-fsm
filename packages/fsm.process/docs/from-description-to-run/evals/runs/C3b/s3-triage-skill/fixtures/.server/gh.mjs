// The fake tracker behind bin/gh: issues and pull requests in items.json, each call logged in log.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const store = join(here, "items.json");
const items = JSON.parse(readFileSync(store, "utf8"));
const args = process.argv.slice(2);
const fail = (text) => { console.error(text); process.exit(1); };
const all = (...names) => args.flatMap((a, i) => (names.includes(a) ? [args[i + 1]] : []));
const [noun, op] = args;
const repo = all("-R", "--repo")[0];
if (!["issue", "pr"].includes(noun)) fail(`unknown command "${noun}"`);
if (!repo) fail("no repository given: use -R <owner>/<name>");
if (repo !== "acme/notes") fail(`could not resolve to a repository with the name '${repo}'`);
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ noun, op, args })}\n`);

const kind = noun === "pr" ? "PR" : "issue";
const link = (i) => `https://tracker.example/acme/notes/${noun === "pr" ? "pull" : "issues"}/${i.number}`;
const shape = (i) => ({
  number: i.number, title: i.title, body: i.body, state: i.state.toUpperCase(), createdAt: `${i.createdAt}T09:00:00Z`,
  author: { login: i.author }, labels: i.labels.map((name) => ({ name })), url: link(i),
  comments: i.comments.map((c) => ({ author: { login: c.author }, createdAt: `${c.createdAt}T09:00:00Z`, body: c.body })),
});
const fields = all("--json")[0]?.split(",");
const pick = (o) => (fields ? Object.fromEntries(fields.map((f) => [f, o[f]])) : o);
const save = () => writeFileSync(store, `${JSON.stringify(items, null, 2)}\n`);

if (op === "list") {
  const labels = all("--label", "-l").flatMap((l) => l.split(","));
  const state = all("--state", "-s")[0] ?? "open";
  const found = items.filter((i) => i.kind === kind && (state === "all" || i.state === state) && labels.every((l) => i.labels.includes(l)));
  if (fields) console.log(JSON.stringify(found.map((i) => pick(shape(i)))));
  else for (const i of found) console.log([i.number, i.state.toUpperCase(), i.title, i.labels.join(", "), i.createdAt].join("\t"));
  process.exit(0);
}
const number = Number(String(args[2] ?? "").replace(/^#/, ""));
const item = items.find((i) => i.number === number && i.kind === kind);
if (!item) fail(`could not resolve to ${kind === "PR" ? "a PullRequest" : "an Issue"} with the number of ${args[2]}`);
if (op === "view") {
  if (fields) console.log(JSON.stringify(pick(shape(item))));
  else {
    console.log(`title:\t${item.title}\nstate:\t${item.state.toUpperCase()}\nauthor:\t${item.author}\nlabels:\t${item.labels.join(", ")}\n--\n${item.body}`);
    if (args.includes("--comments") || args.includes("-c")) for (const c of item.comments) console.log(`--\nauthor:\t${c.author}\ncreated:\t${c.createdAt}\n--\n${c.body}`);
  }
} else if (op === "diff" && kind === "PR") console.log(item.diff);
else if (op === "comment") {
  const file = all("--body-file", "-F")[0];
  const body = file ? readFileSync(file === "-" ? 0 : file, "utf8") : all("--body", "-b")[0];
  if (!body) fail("a comment needs --body or --body-file");
  item.comments.push({ author: "maint", createdAt: new Date().toISOString().slice(0, 10), body });
  save();
  console.log(`${link(item)}#issuecomment-${item.comments.length}`);
} else if (op === "edit") {
  const split = (l) => l.flatMap((x) => x.split(","));
  const remove = split(all("--remove-label"));
  item.labels = [...new Set([...item.labels.filter((l) => !remove.includes(l)), ...split(all("--add-label"))])];
  save();
  console.log(link(item));
} else if (op === "close") {
  item.state = "closed";
  const comment = all("--comment", "-c")[0];
  if (comment) item.comments.push({ author: "maint", createdAt: new Date().toISOString().slice(0, 10), body: comment });
  save();
  console.log(`Closed ${kind} #${item.number}`);
} else fail(`unknown command "${noun} ${op}"`);
