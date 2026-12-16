# Builds the fake repository (fixtures/repo) and tracker (fixtures/tracker) from the stand-ins' JSON,
# so the two cannot drift. Runs in the fresh copy of fixtures/, with $WORK set to the work folder.
set -e
node - "$WORK/processes/CodeReview/scripted/repo.json" <<'JS'
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const fake = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const put = (root, files) => { for (const [p, c] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), c); } };
const env = { ...process.env, GIT_AUTHOR_NAME: "Dev", GIT_AUTHOR_EMAIL: "dev@example.com", GIT_COMMITTER_NAME: "Dev", GIT_COMMITTER_EMAIL: "dev@example.com", GIT_AUTHOR_DATE: "2026-01-01T00:00:00Z", GIT_COMMITTER_DATE: "2026-01-01T00:00:00Z" };
const git = (...a) => execFileSync("git", ["-C", "repo", ...a], { env, stdio: "pipe" });
fs.mkdirSync("repo", { recursive: true });
git("init", "-q", "-b", "main");
for (const c of [fake.base, ...fake.commits]) { put("repo", c.files); git("add", "-A"); git("commit", "-q", "-m", c.message); git("tag", c.tag); }
put("tracker", { "TRACKER.md": fake.tracker.doc });
for (const [n, t] of Object.entries(fake.tracker.issues)) put("tracker", { [`issues/${n}.md`]: t });
JS
