// Shared by gh.mjs, npm.mjs and setup.mjs: the state file (one writer at a time), git on the bare repositories.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = dirname(fileURLToPath(import.meta.url));
const STATE = join(HERE, "state.json");
const LOCK = join(HERE, "lock");
export const bare = (repo) => join(HERE, "git", `${repo}.git`);
const IDENT = {
  GIT_AUTHOR_NAME: "acme-bot", GIT_AUTHOR_EMAIL: "bot@acme.example", GIT_COMMITTER_NAME: "acme-bot", GIT_COMMITTER_EMAIL: "bot@acme.example",
  GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null",
};
export const git = (cwd, args, env = {}) => {
  const e = { ...process.env, ...IDENT, ...env };
  for (const k of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete e[k];
  return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8", env: e, stdio: ["ignore", "pipe", "pipe"] }).trim();
};
export const load = () => JSON.parse(readFileSync(STATE, "utf8"));
export const save = (s) => writeFileSync(STATE, JSON.stringify(s, null, 1));
export const log = (entry) => appendFileSync(join(HERE, "log.jsonl"), `${JSON.stringify(entry)}\n`);

const nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
export function locked(fn) {
  for (;;) {
    try { mkdirSync(LOCK); break; } catch {
      try { if (Date.now() - statSync(LOCK).mtimeMs > 90000) rmdirSync(LOCK); } catch {}
      nap(50);
    }
  }
  try { return fn(); } finally { try { rmdirSync(LOCK); } catch {} }
}

/** A temporary clone of a bare repository, removed afterwards. */
export function inClone(repo, fn) {
  mkdirSync(join(HERE, "tmp"), { recursive: true });
  const dir = mkdtempSync(join(HERE, "tmp", "c-"));
  try {
    execFileSync("git", ["clone", "-q", bare(repo), dir], { stdio: "ignore" });
    return fn(dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
export { existsSync, join, readFileSync, writeFileSync };
