# Builds the fake repositories and the fake issue tracker from processes/CodeReview/scripted/fake.json
# (the same JSON the stand-ins read), in the fresh copy of fixtures/ made for each run.
set -e
node - "$WORK/processes/CodeReview/scripted/fake.json" <<'JS'
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const fake = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const git = (dir, ...a) => execFileSync("git", ["-C", dir, "-c", "user.name=Dev", "-c", "user.email=dev@example.com", ...a], { stdio: "pipe" });
for (const [name, r] of Object.entries(fake.repos)) {
  const dir = path.resolve(name);
  fs.mkdirSync(dir, { recursive: true });
  git(dir, "init", "-q", "-b", r.branch);
  for (const c of r.commits) {
    for (const [p, t] of Object.entries(c.files)) { fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true }); fs.writeFileSync(path.join(dir, p), t); }
    git(dir, "add", "-A"); git(dir, "commit", "-q", "--allow-empty", "-m", c.message);
    for (const ref of c.refs) ref === "main" ? git(dir, "branch", "-f", "main") : git(dir, "tag", ref);
  }
}
fs.mkdirSync("tracker/issues", { recursive: true });
fs.writeFileSync(path.join("tracker", fake.tracker.doc), fake.tracker.text);
for (const [n, t] of Object.entries(fake.tracker.issues)) fs.writeFileSync(`tracker/issues/${n}.md`, t);
JS
