// Builds the fake repositories and the fake tracker from processes/CodeReview/scripted/repos.json
// (the same JSON the stand-ins read), in the current folder (a fresh copy of fixtures/).
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
const data = JSON.parse(readFileSync(process.argv[2], "utf8"));
const git = (cwd, ...args) => execFileSync("git", ["-c", "user.name=Dev", "-c", "user.email=dev@example.com", ...args], { cwd, stdio: "pipe" });
const put = (root, files) => { for (const [p, c] of Object.entries(files)) { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), c); } };
for (const [name, repo] of Object.entries(data.repos)) {
  const root = join("repos", name); mkdirSync(root, { recursive: true });
  git(root, "init", "-q", "-b", "main"); put(root, repo.base); git(root, "add", "-A"); git(root, "commit", "-q", "-m", "Initial commit");
  git(root, "checkout", "-q", "-b", repo.branch);
  for (const c of repo.commits) { put(root, c.files); git(root, "add", "-A"); git(root, "commit", "-q", "-m", c.message); }
}
mkdirSync("tracker/issues", { recursive: true });
writeFileSync("tracker/README.md", "# Issue tracker\n\nIssues of this project are Markdown files in the folder `issues/` next to this file: issue #N is `issues/N.md`.\nTo fetch an issue, read that file. An issue with no file does not exist.\n");
for (const [n, text] of Object.entries(data.tracker)) writeFileSync(`tracker/issues/${n}.md`, text);
