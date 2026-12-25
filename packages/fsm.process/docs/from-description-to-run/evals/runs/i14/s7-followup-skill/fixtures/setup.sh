# Builds the fake world in the run's copy (cwd): origin/<repo>.git from seed/<repo>/ (generic seeds for
# repositories without one), and host/state.json (the tracker, the pull requests, the npm registry) from world.json.
set -e
here=$(pwd)
export GIT_AUTHOR_NAME=Fixture GIT_AUTHOR_EMAIL=fixture@example.invalid GIT_COMMITTER_NAME=Fixture GIT_COMMITTER_EMAIL=fixture@example.invalid
export GIT_AUTHOR_DATE="2026-01-01T00:00:00Z" GIT_COMMITTER_DATE="2026-01-01T00:00:00Z"
mkdir -p origin host
node -e '
const fs = require("fs"); const w = JSON.parse(fs.readFileSync("world.json", "utf8"));
for (const [repo, r] of Object.entries(w.repos)) {
  if (r.noOrigin) continue;
  const name = repo.split("/")[1]; const dir = "seed/" + name;
  if (fs.existsSync(dir)) continue;
  fs.mkdirSync(dir + "/.github/workflows", { recursive: true });
  const pkgs = r.packages.length ? r.packages : [{ name: "@acme/" + name, version: "0.0.0", private: true }];
  fs.writeFileSync(dir + "/package.json", JSON.stringify({ name: pkgs[0].name, version: pkgs[0].version, scripts: { test: "node test.js" } }, null, 2) + "\n");
  for (const p of pkgs.slice(1)) { fs.mkdirSync(dir + "/packages/" + p.name.split("/")[1], { recursive: true });
    fs.writeFileSync(dir + "/packages/" + p.name.split("/")[1] + "/package.json", JSON.stringify({ name: p.name, version: p.version }, null, 2) + "\n"); }
  fs.writeFileSync(dir + "/test.js", r.ciRed ? "throw new Error(\"harness timed out after 30s\");\n" : "console.log(\"ok\");\n");
  if (!r.noRelease) fs.writeFileSync(dir + "/PUBLISHING.md", fs.readFileSync("seed/core/PUBLISHING.md", "utf8").split("@acme/core").join(pkgs[0].name));
  if (!r.noRelease) fs.copyFileSync("seed/core/.github/workflows/ci.yml", dir + "/.github/workflows/ci.yml");
  if (name === "research") fs.mkdirSync(dir + "/handoffs", { recursive: true }), fs.writeFileSync(dir + "/handoffs/README.md", "Handoff notes.\n");
}
const issues = {}; for (const [ref, i] of Object.entries(w.issues)) issues[ref] = { ...i, number: Number(ref.split("#")[1]), comments: i.comments.map((c) => ({ ...c, createdAt: "2026-12-20T10:00:00Z" })) };
for (const [ref, i] of Object.entries(issues)) if (/Claimed:/.test(i.comments.map((c) => c.body).join("\n"))) i.labels.push("in-progress");
fs.writeFileSync("host/state.json", JSON.stringify({ issues, prs: {}, runs: [], packages: w.packages, repos: w.repos, next: 100 }, null, 2));
'
for d in seed/*/; do
  name=$(basename "$d")
  rm -rf "work-$name"; cp -r "$d" "work-$name"
  (cd "work-$name" && git init -q -b main && git add -A && git commit -q -m "initial" && git clone -q --bare . "$here/origin/$name.git")
  rm -rf "work-$name"
done
: > host/log.jsonl
