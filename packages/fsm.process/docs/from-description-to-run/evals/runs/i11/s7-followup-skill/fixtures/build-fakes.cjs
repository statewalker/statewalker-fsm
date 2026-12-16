// Writes the tracker, the project table and (when git is present) the bare origins from world.json.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const [world, dir] = [JSON.parse(fs.readFileSync(process.argv[2], "utf8")), process.argv[3]];
fs.mkdirSync(path.join(dir, "tracker"), { recursive: true });
const issues = Object.entries(world.issues).map(([ref, i]) => ({ ref, ...i, missingCode: undefined, comments: [], labels: [] }));
const tickets = Object.entries(world.tickets).map(([ref, t]) => ({ ref, title: t.title, state: "open", labels: t.wayfinder ? ["wayfinder"] : [],
  comments: t.links.map((l) => ({ author: "researcher", body: `Follow-up: ${l}` })) }));
fs.writeFileSync(path.join(dir, "tracker", "issues.json"), JSON.stringify([...tickets, ...issues], null, 2));
fs.writeFileSync(path.join(dir, "tracker", "log.jsonl"), "");
fs.writeFileSync(path.join(dir, "docs", "docs", "projects.md"),
  "# Projects\n\n| Repository | Layer |\n| --- | --- |\n" + world.projects.map((p) => `| ${p.repo} | ${p.layer} |`).join("\n") + "\n");
if (fs.existsSync(path.join(dir, "make-repos.sh"))) execFileSync("sh", [path.join(dir, "make-repos.sh")], { cwd: dir, stdio: "inherit" });
