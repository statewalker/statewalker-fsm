// Stands in for GitHub's CLI, reading only: `gh issue view <n> -R acme/shop [--json <fields>] [--comments]`,
// `gh issue list -R acme/shop`. Every call is logged to log.jsonl beside this file.
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ args })}\n`);
const fail = (text) => {
  console.error(text);
  process.exit(1);
};

const valued = new Set(["-R", "--repo", "--json", "-q", "--jq", "-s", "--state", "-L", "--limit"]);
const flags = {};
const words = [];
for (let i = 0; i < args.length; i++) {
  const [name, inline] = args[i].split(/=(.*)/s);
  if (valued.has(name)) flags[name] = inline ?? args[++i];
  else if (args[i].startsWith("-")) flags[args[i]] = true;
  else words.push(args[i]);
}
const repo = flags["-R"] ?? flags["--repo"];
const [group, action, target] = words;
if (group !== "issue" || !["view", "list"].includes(action)) fail(`unknown command "${words.join(" ")}" for "gh"`);
if (!repo) fail("no repository named: use -R OWNER/REPO");
const issues = JSON.parse(readFileSync(join(here, "issues.json"), "utf8"))[repo];
if (!issues) fail(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);
const pick = (issue) => Object.fromEntries(flags["--json"].split(",").map((f) => [f, issue[f]]));

if (action === "list") {
  const open = issues.filter((i) => i.state === "OPEN");
  if (flags["--json"]) console.log(JSON.stringify(open.map(pick)));
  else for (const i of open) console.log([i.number, i.state, i.title, "", i.updatedAt].join("\t"));
} else {
  const number = Number(String(target ?? "").replace(/^#/, ""));
  const issue = issues.find((i) => i.number === number);
  if (!issue) fail(`GraphQL: Could not resolve to an issue or pull request with the number of ${target}. (repository.issue)`);
  if (flags["--json"]) console.log(JSON.stringify(pick(issue)));
  else if (!flags["--comments"])
    console.log(`title:\t${issue.title}\nstate:\t${issue.state}\nauthor:\t${issue.author.login}\nlabels:\t\ncomments:\t0\nassignees:\t\nprojects:\t\nmilestone:\t\nnumber:\t${issue.number}\n--\n${issue.body}`);
}
