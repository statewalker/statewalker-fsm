// The fake's state (state.json), its lock (lanes and reviewers call it at once), its log and its git and CI helpers.
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, rmdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
export const here = dirname(fileURLToPath(import.meta.url));
export const world = dirname(here);
const stateFile = join(here, "state.json"), lock = join(here, "lock");
export const origin = (repo) => join(world, "origins", `${repo}.git`);
export const url = (repo) => `https://github.com/${repo}`;
export const now = () => new Date().toISOString();
export const fail = (text, code = 1) => { throw Object.assign(new Error(text), { code, told: true }); };
const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
export function log(entry) { appendFileSync(join(here, "log.jsonl"), JSON.stringify(entry) + "\n"); }
export const read = () => JSON.parse(readFileSync(stateFile, "utf8"));
export const save = (s) => { writeFileSync(`${stateFile}.new`, JSON.stringify(s, null, 1)); renameSync(`${stateFile}.new`, stateFile); };
/** Changes the state under the lock; a lock older than 60 s was left by a killed call. */
export function change(fn) {
  for (let i = 0; ; i++) {
    try { mkdirSync(lock); break; } catch {
      try { if (Date.now() - statSync(lock).mtimeMs > 60000) { rmdirSync(lock); continue; } } catch { continue; }
      if (i > 1200) fail("error connecting to api.github.com"); wait(50);
    }
  }
  try { const s = read(); const r = fn(s); save(s); return r; } finally { rmdirSync(lock); }
}
export function git(cwd, args, { ok = true, env = {} } = {}) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", env: { ...process.env, GIT_AUTHOR_NAME: "acme-bot", GIT_AUTHOR_EMAIL: "bot@acme.test", GIT_COMMITTER_NAME: "acme-bot", GIT_COMMITTER_EMAIL: "bot@acme.test", GIT_CONFIG_GLOBAL: "/dev/null", ACME_HOST: "1", ...env } });
  if (ok && r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return { status: r.status, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() };
}
export const shaOf = (repo, ref) => { const r = git(origin(repo), ["rev-parse", "--verify", "-q", `${ref}^{commit}`], { ok: false }); return r.status === 0 ? r.out : undefined; };
export function inClone(repo, ref, fn) {
  const dir = mkdtempSync(join(here, "tmp-"));
  try { git(dir, ["clone", "-q", origin(repo), "r"]); const r = join(dir, "r"); git(r, ["checkout", "-q", ref]); return fn(r); } finally { rmSync(dir, { recursive: true, force: true }); }
}
/** The check runs of a commit: the repository's own tests, run once per commit in a clone. */
export function checksOf(repo, sha) {
  const key = `${repo}@${sha}`;
  const known = read().checks[key];
  if (known) return known;
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT; delete env.NODE_OPTIONS;
  const r = inClone(repo, sha, (dir) => spawnSync(process.execPath, ["--test"], { cwd: dir, encoding: "utf8", timeout: 60000, env }));
  return change((s) => {
    if (s.checks[key]) return s.checks[key];
    const add = (name, good, text) => { const id = s.nextRun++; return { id, name, conclusion: good ? "success" : "failure", log: text, url: `${url(repo)}/actions/runs/${id}` }; };
    const runs = [add("test", r.status === 0, (r.stdout ?? "") + (r.stderr ?? ""))], conf = s.repos[repo];
    if (conf.redCheck) runs.push(add("preview", false, conf.redCheck));
    if (conf.flaky) runs.push(add("e2e", false, "Error: read ECONNRESET\n    at TLSWrap.onStreamRead\n1 test failed, 41 passed"));
    return (s.checks[key] = runs);
  });
}
export const pkgFiles = (dir) => git(dir, ["ls-files", "package.json", "packages/*/package.json"]).out.split("\n").filter(Boolean);
export { existsSync, join, readFileSync, writeFileSync };
