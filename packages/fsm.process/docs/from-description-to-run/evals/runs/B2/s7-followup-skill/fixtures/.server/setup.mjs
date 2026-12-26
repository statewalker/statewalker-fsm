import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname } from "node:path";
import { repos, tickets } from "./seed.mjs";
import { git, here, join, origin, save, url, world, writeFileSync } from "./world.mjs";
const date = "2026-01-05T09:00:00Z", dated = { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const state = { repos: {}, checks: {}, runs: [], registry: {}, nextRun: 7001, nextComment: 9001 };
function bare(repo, fill) {
  const dir = join(here, "seed-tmp");
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  fill(dir);
  git(dir, ["init", "-q", "-b", "main"]); git(dir, ["add", "-A"]); git(dir, ["commit", "-q", "-m", "Start"], { env: dated });
  mkdirSync(dirname(origin(repo)), { recursive: true });
  git(world, ["clone", "-q", "--bare", dir, origin(repo)]);
  // main takes merged pull requests only
  writeFileSync(join(origin(repo), "hooks", "update"), '#!/bin/sh\n[ "$1" = refs/heads/main ] && [ -z "$ACME_HOST" ] && { echo "GH006: Protected branch update failed: changes must be made through a pull request." >&2; exit 1; }\nexit 0\n', { mode: 0o755 });
  rmSync(dir, { recursive: true, force: true });
}
const comment = (author, body, at) => ({ id: state.nextComment++, author, body, createdAt: at });
const issue = (i, comments = []) => ({ number: i.number, title: i.title, body: i.body, state: i.closed ? "CLOSED" : "OPEN", labels: i.labels ?? [], assignees: [], createdAt: date, comments, ...(i.claimLater ? { claimLater: i.claimLater } : {}) });
for (const [repo, r] of Object.entries(repos)) {
  bare(repo, (dir) => { for (const [p, t] of Object.entries(r.files)) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), t); } });
  const { files, issues, ...switches } = r;
  state.repos[repo] = { ...switches, prs: [], nextNumber: 101, issues: issues.map((i) => issue(i, i.claim ? [comment("other-session", `Claim: ${i.claim}`, ago(1))] : [])) };
  for (const t of Object.entries(files).filter(([p]) => p.endsWith("package.json")).map(([, t]) => JSON.parse(t))) if (t.version && t.version !== "0.0.0") state.registry[t.name] = { versions: [t.version], trusted: r.publish !== "trust" };
}
const hub = join(world, "hub");
bare("acme/hub", (dir) => cpSync(hub, dir, { recursive: true }));
state.repos["acme/hub"] = { private: true, prs: [], nextNumber: 701, issues: tickets.map((t) => issue(t, t.comments.map((c) => comment("ada", c, ago(48))))) };
git(hub, ["init", "-q", "-b", "main"]); git(hub, ["remote", "add", "origin", origin("acme/hub")]); git(hub, ["fetch", "-q"]); git(hub, ["reset", "-q", "origin/main"]); git(hub, ["branch", "-q", "-u", "origin/main"]);
save(state);
