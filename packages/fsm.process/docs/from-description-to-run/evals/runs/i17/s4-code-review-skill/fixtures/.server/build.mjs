// Builds the fake world from the stand-ins' JSON copy (processes/CodeReview/scripted/world.json):
// one git repository per case under repos/, fixed dates so ids are fixed; the tracker's issues under .server/issues/.
// Prints the derived ids (refs, log lines) as JSON.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
const [worldFile, out] = process.argv.slice(2);
const world = JSON.parse(readFileSync(worldFile, "utf8"));
const env = { ...process.env, GIT_AUTHOR_NAME: "Dev", GIT_AUTHOR_EMAIL: "dev@example.com", GIT_COMMITTER_NAME: "Dev", GIT_COMMITTER_EMAIL: "dev@example.com", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
const derived = {};
for (const [name, r] of Object.entries(world.repos)) {
  const dir = join(out, "repos", name);
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const git = (...a) => execFileSync("git", ["-C", dir, ...a], { env, encoding: "utf8" }).trim();
  const put = (files) => { for (const [p, c] of Object.entries(files)) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), c); } };
  let day = 1;
  const commit = (msg) => { const d = `2026-01-0${day++}T10:00:00Z`; execFileSync("git", ["-C", dir, "commit", "-q", "-m", msg], { env: { ...env, GIT_AUTHOR_DATE: d, GIT_COMMITTER_DATE: d } }); };
  git("init", "-q", "-b", "main");
  put(r.main); git("add", "-A"); commit("Initial commit");
  git("checkout", "-q", "-b", r.branch);
  for (const c of r.commits) { put(c.files); git("add", "-A"); commit(c.message); }
  const log = git("log", "main..HEAD", "--oneline");
  derived[name] = { main: git("rev-parse", "main"), head: git("rev-parse", "HEAD"), log: log ? log.split("\n") : [] };
}
mkdirSync(join(out, ".server", "issues"), { recursive: true });
for (const [n, text] of Object.entries(world.issues)) writeFileSync(join(out, ".server", "issues", `${n}.md`), text);
console.log(JSON.stringify(derived));
