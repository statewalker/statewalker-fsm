# Builds the fake repository (./repo) and the fake tracker (./tracker) from the stand-ins' JSON copies,
# so the fakes and the stand-ins cannot drift. Runs in a fresh copy of fixtures/, with $WORK set.
set -e
node - "$WORK/processes/CodeReview/scripted" <<'JS'
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const dir = process.argv[2];
const repo = JSON.parse(fs.readFileSync(path.join(dir, "repo.json"), "utf8"));
const tracker = JSON.parse(fs.readFileSync(path.join(dir, "tracker.json"), "utf8"));
const put = (root, files) => { for (const [p, c] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), c); } };
fs.mkdirSync("tracker/issues", { recursive: true });
fs.writeFileSync("tracker/TRACKER.md", tracker.doc);
for (const [n, t] of Object.entries(tracker.issues)) fs.writeFileSync(`tracker/issues/${n}.md`, t);
fs.mkdirSync("repo", { recursive: true });
let day = 1;
const env = () => ({ ...process.env, GIT_AUTHOR_NAME: "Dev", GIT_AUTHOR_EMAIL: "dev@example.com", GIT_COMMITTER_NAME: "Dev", GIT_COMMITTER_EMAIL: "dev@example.com",
  GIT_AUTHOR_DATE: `2026-01-0${day} 10:00:00 +0000`, GIT_COMMITTER_DATE: `2026-01-0${day++} 10:00:00 +0000` });
const git = (a) => execSync(`git ${a}`, { cwd: "repo", env: env(), stdio: "pipe" });
git("init -q -b main");
put("repo", repo.main.files); git("add -A"); git(`commit -q -m ${JSON.stringify(repo.main.message)}`);
git(`checkout -q -b ${repo.branch}`);
for (const c of repo.commits) { put("repo", c.files); git("add -A"); git(`commit -q -m ${JSON.stringify(c.message)}`); if (c.tag) git(`tag ${c.tag}`); }
JS
