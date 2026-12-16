// Writes the fake repository and the fake tracker's issues from the stand-ins' JSON (run by setup.sh).
import fs from "node:fs";
import path from "node:path";
const [, , source, root] = process.argv;
const fake = JSON.parse(fs.readFileSync(source, "utf8"));
for (const [p, text] of Object.entries(fake.repo)) {
  const f = path.join(root, "repo", p);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
}
const issues = path.join(root, "tracker", "issues");
fs.mkdirSync(issues, { recursive: true });
for (const issue of fake.tracker) fs.writeFileSync(path.join(issues, `${issue.number}.json`), JSON.stringify(issue, null, 2) + "\n");
fs.rmSync(path.join(root, "tracker", "build.mjs"));
console.log(`tracker: ${fake.tracker.length} issue(s)`);
