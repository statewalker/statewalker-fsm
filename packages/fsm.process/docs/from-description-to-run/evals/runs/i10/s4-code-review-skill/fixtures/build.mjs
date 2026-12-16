// Builds the fakes from processes/CodeReview/scripted/repos.json (the stand-ins' copy, so the two
// cannot drift): one git repository per case under repos/<case>, HEAD on the case's feature branch,
// main holding the base (and the case's spec file, when it has one), and the issue tracker.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const data = JSON.parse(readFileSync(process.argv[2], "utf8"));
const here = process.cwd();
const write = (root, files) => {
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), text);
  }
};
const git = (cwd, ...args) => execFileSync("git", args, { cwd, stdio: "pipe" });

for (const [name, c] of Object.entries(data.repos)) {
  const root = join(here, "repos", name);
  mkdirSync(root, { recursive: true });
  git(root, "init", "-q", "-b", "main");
  git(root, "config", "user.email", "dev@example.com");
  git(root, "config", "user.name", "Dev");
  write(root, data.base.files);
  if (c.specAt) write(root, { [c.specAt]: data.spec });
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", data.base.message);
  git(root, "checkout", "-q", "-b", c.branch);
  write(root, data.feature.files);
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", c.message);
}

const t = data.tracker;
write(join(here, "tracker"), {
  "TRACKER.md":
    "# Issue tracker\n\nIssues live in this folder as Markdown files: issue #N is `issues/N.md`, next to this document.\nTo fetch an issue referenced as `#N` (or `Closes #N`), read `issues/N.md`.\n",
  [`issues/${t.issue}.md`]: `# #${t.issue} ${t.title}\n\n${data.spec.replace(/^# .*\n\n/, "")}`,
});
