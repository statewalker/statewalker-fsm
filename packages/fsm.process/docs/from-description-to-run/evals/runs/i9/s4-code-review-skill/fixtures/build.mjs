import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
const [, , jsonPath, out] = process.argv;
const { base, repos, tracker } = JSON.parse(readFileSync(jsonPath, "utf8"));
const put = (root, files) => { for (const [p, c] of Object.entries(files)) { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), c); } };
const git = (cwd, ...a) => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...a], { cwd, stdio: "pipe" });
for (const [name, r] of Object.entries(repos)) {
  const dir = join(out, "repos", name); mkdirSync(dir, { recursive: true });
  git(dir, "init", "-q", "-b", "main"); put(dir, base); git(dir, "add", "-A"); git(dir, "commit", "-q", "-m", "Initial shop");
  git(dir, "checkout", "-q", "-b", r.branch);
  for (const c of r.commits) { put(dir, c.files); git(dir, "add", "-A"); git(dir, "commit", "-q", "-m", c.message); }
}
mkdirSync(join(out, "tracker", "issues"), { recursive: true });
writeFileSync(join(out, "tracker", "TRACKER.md"), tracker.doc);
for (const [n, t] of Object.entries(tracker.issues)) writeFileSync(join(out, "tracker", "issues", `${n}.md`), t);
