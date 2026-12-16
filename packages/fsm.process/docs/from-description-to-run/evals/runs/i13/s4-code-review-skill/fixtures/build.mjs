// Writes the fakes described by fake.json into <out>: docs as files, repos as git repositories
// with fixed dates and author, so commit SHAs are the same on every run.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const [, , json, out] = process.argv;
const fake = JSON.parse(readFileSync(json, "utf8"));
const put = (root, files) => { for (const [p, c] of Object.entries(files)) { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), c); } };
put(out, fake.docs);
const env = { ...process.env, GIT_AUTHOR_NAME: "Dev", GIT_AUTHOR_EMAIL: "dev@example.com", GIT_COMMITTER_NAME: "Dev", GIT_COMMITTER_EMAIL: "dev@example.com", GIT_AUTHOR_DATE: "2026-01-01T00:00:00Z", GIT_COMMITTER_DATE: "2026-01-01T00:00:00Z" };
for (const [name, r] of Object.entries(fake.repos)) {
  const dir = join(out, "repos", name); mkdirSync(dir, { recursive: true });
  const git = (...a) => execFileSync("git", ["-C", dir, "-c", "commit.gpgsign=false", ...a], { env, stdio: "pipe" }).toString().trim();
  git("init", "-q", "-b", "main");
  put(dir, r.main); git("add", "-A"); git("commit", "-q", "-m", "Initial commit");
  git("checkout", "-q", "-b", r.branch);
  for (const c of r.commits) { put(dir, c.files); git("add", "-A"); git("commit", "-q", "-m", c.message); }
}
