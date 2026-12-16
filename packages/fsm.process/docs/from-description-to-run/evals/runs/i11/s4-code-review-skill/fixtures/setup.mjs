import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
const [, , jsonPath, root] = process.argv;
const data = JSON.parse(readFileSync(jsonPath, "utf8"));
const env = { ...process.env, GIT_AUTHOR_NAME: "Dev", GIT_AUTHOR_EMAIL: "dev@example.com", GIT_COMMITTER_NAME: "Dev",
  GIT_COMMITTER_EMAIL: "dev@example.com", GIT_AUTHOR_DATE: "2026-01-01T10:00:00Z", GIT_COMMITTER_DATE: "2026-01-01T10:00:00Z" };
for (const [name, repo] of Object.entries(data.repos)) {
  const dir = join(root, "repos", name);
  mkdirSync(dir, { recursive: true });
  const git = (...a) => execFileSync("git", ["-c", "init.defaultBranch=main", ...a], { cwd: dir, env, stdio: "pipe" });
  git("init", "-q");
  const commit = (c) => {
    for (const [p, text] of Object.entries(c.files)) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), text); }
    git("add", "-A"); git("commit", "-q", "-m", c.message);
  };
  repo.main.forEach((c, i) => { commit(c); for (const [t, at] of Object.entries(repo.tags)) if (at === i) git("tag", t); });
  git("checkout", "-q", "-b", repo.head);
  repo.branch.forEach(commit);
}
mkdirSync(join(root, "tracker/issues"), { recursive: true });
for (const [n, text] of Object.entries(data.tracker)) writeFileSync(join(root, "tracker/issues", `${n}.md`), text);
