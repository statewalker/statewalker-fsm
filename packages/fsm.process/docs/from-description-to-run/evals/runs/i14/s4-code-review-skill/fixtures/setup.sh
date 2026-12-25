# Builds the fakes in the run's copy of fixtures/ from processes/CodeReview/scripted/fake.json
# (the stand-ins' copy): git repositories under repos/<case>, the tracker's issues, a spec document.
set -e
node - "$WORK/processes/CodeReview/scripted/fake.json" <<'JS'
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const fake = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const env = { ...process.env, GIT_AUTHOR_NAME: "Dev", GIT_AUTHOR_EMAIL: "dev@example.com", GIT_COMMITTER_NAME: "Dev",
  GIT_COMMITTER_EMAIL: "dev@example.com", GIT_AUTHOR_DATE: "2026-01-01T10:00:00Z", GIT_COMMITTER_DATE: "2026-01-01T10:00:00Z" };
const git = (dir, ...args) => execFileSync("git", ["-C", dir, ...args], { env, stdio: ["ignore", "pipe", "pipe"] }).toString();
const put = (dir, files) => { for (const [p, c] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true }); fs.writeFileSync(path.join(dir, p), c); } };
for (const [name, r] of Object.entries(fake.repos)) {
  const dir = path.resolve("repos", name);
  fs.mkdirSync(dir, { recursive: true });
  git(dir, "init", "-q", "-b", "main");
  put(dir, { ...fake.base, ...r.files });
  git(dir, "add", "-A"); git(dir, "commit", "-q", "-m", "Initial report-kit");
  git(dir, "checkout", "-q", "-b", r.branch);
  for (const c of r.commits) { put(dir, c.files); git(dir, "add", "-A"); git(dir, "commit", "-q", "-m", c.message); }
}
for (const [alias, of] of Object.entries(fake.aliases)) fs.cpSync(path.resolve("repos", of), path.resolve("repos", alias), { recursive: true });
fs.mkdirSync("tracker/issues", { recursive: true });
for (const [n, t] of Object.entries(fake.issues)) fs.writeFileSync(`tracker/issues/${n}.md`, t);
fs.writeFileSync("docs/tidy-spec.md", fake.specPathDoc);
JS
