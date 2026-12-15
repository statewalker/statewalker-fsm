# Builds the fake repository (fixtures/repo) and the fake tracker (fixtures/tracker) from
# processes/CodeReview/scripted/repo.json, the same JSON the stand-ins read. Runs in the run's copy.
set -e
node - "$WORK/processes/CodeReview/scripted/repo.json" <<'JS'
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const fake = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const repo = path.resolve("repo");
fs.mkdirSync(repo, { recursive: true });
const git = (c) => execSync(`git ${c}`, { cwd: repo, stdio: "pipe" }).toString();
git("init -q -b main");
git("config user.email dev@example.com"); git("config user.name Dev"); git("config commit.gpgsign false");
const commit = (c) => {
  for (const [p, t] of Object.entries(c.files)) { fs.mkdirSync(path.dirname(path.join(repo, p)), { recursive: true }); fs.writeFileSync(path.join(repo, p), t); }
  git("add -A"); git(`commit -q -m ${JSON.stringify(c.subject)}`);
  if (c.tag) git(`tag ${c.tag}`);
};
fake.base.forEach(commit);
git(`checkout -q -b ${fake.branch}`);
fake.feature.forEach(commit);
fs.mkdirSync("tracker/issues", { recursive: true });
fs.writeFileSync("tracker/README.md", "Issues live in issues/<n>.md next to this file; fetch issue #n by reading issues/<n>.md.\n");
for (const [n, t] of Object.entries(fake.tracker)) fs.writeFileSync(`tracker/issues/${n}.md`, t);
JS
