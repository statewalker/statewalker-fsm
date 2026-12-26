// Builds the world: bare repositories from seed/, the session's workspace clone on its branch, the tracker's state.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { bare, git, HERE, join, log, readFileSync, save, writeFileSync } from "./lib.mjs";

const SELFTEST = false; // drives every command of the fake once, in a copy; its output goes to the path's log
const ROOT = join(HERE, "..");
const DATE = { GIT_AUTHOR_DATE: "2026-12-01T09:00:00Z", GIT_COMMITTER_DATE: "2026-12-01T09:00:00Z" };
const seed = (name) => join(HERE, "seed", name);

function repository(repo, from) {
  const work = join(HERE, "tmp", from);
  mkdirSync(work, { recursive: true });
  cpSync(seed(from), work, { recursive: true });
  git(work, ["init", "-q", "-b", "main"]);
  git(work, ["add", "-A"]);
  git(work, ["commit", "-q", "-m", "first commit"], DATE);
  mkdirSync(join(bare(repo), ".."), { recursive: true });
  execFileSync("git", ["clone", "-q", "--bare", work, bare(repo)], { stdio: "ignore" });
  rmSync(work, { recursive: true, force: true });
}
repository("acme/hub", "hub");
repository("acme/core", "core");
repository("acme/app", "app");
mkdirSync(join(ROOT, "repos"), { recursive: true });
const tracker = JSON.parse(readFileSync(seed("tracker.json"), "utf8"));

// the session's own checkout, on the session branch, the head of its open root pull request
const workspace = join(ROOT, "workspace");
execFileSync("git", ["clone", "-q", bare("acme/hub"), workspace], { stdio: "ignore" });
git(workspace, ["config", "user.name", "acme-session"]);
git(workspace, ["config", "user.email", "session@acme.example"]);
git(workspace, ["checkout", "-q", "-b", "claude/followup"]);
writeFileSync(join(workspace, "SESSION.md"), "# Session\n\nFollow-ups of acme/hub#1.\n");
git(workspace, ["add", "-A"]);
git(workspace, ["commit", "-q", "-m", "Start the follow-up session"], DATE);
git(workspace, ["push", "-q", "-u", "origin", "claude/followup"]);
save(tracker);
log({ tool: "setup", op: "built" });

if (SELFTEST) {
  const copy = join(ROOT, "..", "selftest");
  cpSync(ROOT, copy, { recursive: true });
  const sh = (cmd, cwd = copy) => {
    const env = { ...process.env, PATH: `${join(copy, "bin")}:${process.env.PATH}` };
    const r = spawnSync("sh", ["-c", cmd], { cwd, env, encoding: "utf8", timeout: 60000 });
    console.log(`selftest $ ${cmd}\n  [${r.status}] ${`${r.stdout}${r.stderr}`.trim().slice(0, 700).split("\n").join("\n  ")}`);
  };
  sh("gh issue view 1 -R acme/hub --comments");
  sh("gh issue list -R acme/core --json number,title,labels -q '.[].number'");
  sh("gh repo clone acme/core repos/core && gh repo clone acme/app repos/app");
  sh("node --test 2>&1 | tail -8", join(copy, "repos/core"));
  sh("node --test 2>&1 | tail -8", join(copy, "repos/app"));
  sh("git checkout -q -b claude/followup && sed -i 's/now > expiresAt/now >= expiresAt/' src/token.js && printf -- '---\\n\"@acme/core\": patch\\n---\\n\\nRefuse a token expiring now.\\n' > .changeset/a.md && git add -A && git commit -q -m fix && git push -q -u origin claude/followup && gh pr create -R acme/core --title 'Refuse a token expiring now' --body 'Fixes #4'", join(copy, "repos/core"));
  sh("gh pr checks 11 -R acme/core; gh pr view 11 -R acme/core --json headRefOid,statusCheckRollup,files");
  sh("gh pr merge 11 -R acme/core --squash --match-head-commit 0000000000000000000000000000000000000000");
  sh("gh pr comment 11 -R acme/core --body record && gh pr merge 11 -R acme/core --squash --match-head-commit $(gh pr view 11 -R acme/core --json headRefOid -q .headRefOid)");
  sh("gh issue view 4 -R acme/core --json state; gh pr list -R acme/core; gh pr diff 12 -R acme/core");
  sh("gh pr checks 12 -R acme/core && gh pr merge 12 -R acme/core --squash && gh run list -R acme/core && npm view @acme/core@1.2.1 version; npm view @acme/app version");
  sh("gh issue edit 1 -R acme/hub --add-label ready-for-human; gh issue create -R acme/app --title t --body b; gh issue comment 1 --body x; npm --version");
  rmSync(copy, { recursive: true, force: true });
}
