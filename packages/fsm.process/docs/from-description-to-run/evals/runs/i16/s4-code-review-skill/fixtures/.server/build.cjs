const fs = require("fs"), p = require("path"), { execFileSync } = require("child_process");
const [src, out] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(src, "utf8"));
const env = { ...process.env, GIT_AUTHOR_NAME: "Dev", GIT_AUTHOR_EMAIL: "dev@example.com", GIT_COMMITTER_NAME: "Dev", GIT_COMMITTER_EMAIL: "dev@example.com", GIT_CONFIG_NOSYSTEM: "1", HOME: out };
let day = 1;
for (const [name, r] of Object.entries(data.repos)) {
  const dir = p.join(out, "repos", name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const git = (...a) => execFileSync("git", ["-C", dir, ...a], { env, stdio: ["ignore", "pipe", "pipe"] }).toString();
  const put = (files) => { for (const [f, c] of Object.entries(files)) { fs.mkdirSync(p.dirname(p.join(dir, f)), { recursive: true }); fs.writeFileSync(p.join(dir, f), c); } };
  const commit = (msg) => { const d = `2026-01-0${day++}T10:00:00Z`; day = day > 9 ? 1 : day; execFileSync("git", ["-C", dir, "commit", "-q", "-m", msg], { env: { ...env, GIT_AUTHOR_DATE: d, GIT_COMMITTER_DATE: d } }); };
  day = 1;
  git("init", "-q", "-b", "main");
  put(r.base); git("add", "-A"); commit("Initial shop");
  git("tag", "v1.0");
  git("checkout", "-q", "-b", r.branch);
  for (const c of r.commits) { put(c.files); git("add", "-A"); commit(c.message); }
}
fs.mkdirSync(p.join(out, "tracker", "issues"), { recursive: true });
for (const [n, t] of Object.entries(data.tracker)) fs.writeFileSync(p.join(out, "tracker", "issues", `${n}.md`), t);
