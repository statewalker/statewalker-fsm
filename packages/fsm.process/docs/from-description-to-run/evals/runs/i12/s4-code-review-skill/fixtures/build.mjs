// Builds the fake repositories (repos/<case>) and the fake tracker (docs/issues/<n>.md) from the
// stand-in's JSON copy, so the stand-ins and the fake share one source.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const data = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const env = { ...process.env, GIT_AUTHOR_NAME: "Dev", GIT_AUTHOR_EMAIL: "dev@example.com", GIT_COMMITTER_NAME: "Dev",
  GIT_COMMITTER_EMAIL: "dev@example.com", GIT_AUTHOR_DATE: "2026-01-01T10:00:00Z", GIT_COMMITTER_DATE: "2026-01-01T10:00:00Z" };
const put = (root, files) => { for (const [p, c] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), c); } };
for (const [name, c] of Object.entries(data.cases)) {
  const root = path.resolve("repos", name); fs.mkdirSync(root, { recursive: true });
  const git = (...a) => execFileSync("git", a, { cwd: root, env, stdio: "pipe" });
  git("init", "-q", "-b", "main"); put(root, { ...data.base, ...(c.extraMain ?? {}) }); git("add", "-A"); git("commit", "-q", "-m", "Initial service");
  git("checkout", "-q", "-b", c.branch);
  for (const k of c.commits) { put(root, k.files); git("add", "-A"); git("commit", "-q", "-m", k.message); }
}
for (const [n, text] of Object.entries(data.tracker)) put(path.resolve("docs"), { [`issues/${n}.md`]: text });
