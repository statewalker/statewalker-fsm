// Builds .server/state.json and the bare origins from the stand-ins' JSON (the fakes' source).
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const [followupFile, laneFile] = process.argv.slice(2);
const F = JSON.parse(fs.readFileSync(followupFile, "utf8"));
const L = JSON.parse(fs.readFileSync(laneFile, "utf8"));
const world = process.cwd();
const env = { ...process.env, GIT_AUTHOR_DATE: "2026-12-01T10:00:00Z", GIT_COMMITTER_DATE: "2026-12-01T10:00:00Z", GIT_AUTHOR_NAME: "acme", GIT_AUTHOR_EMAIL: "dev@acme.test", GIT_COMMITTER_NAME: "acme", GIT_COMMITTER_EMAIL: "dev@acme.test" };
const git = (cwd, ...a) => execFileSync("git", a, { cwd, env, stdio: ["ignore", "pipe", "pipe"] }).toString().trim();

const state = { issues: {}, next: {}, prs: {}, runs: [], registry: {}, ci: {} };
let commentId = 1;
const comment = (author, body) => ({ id: commentId++, author, body });
for (const [ref, t] of Object.entries(F.tickets)) {
  state.issues[ref] = { title: t.title, body: "Follow-ups are linked in the comments.", state: "open", labels: t.labels.map((n) => n), comments: [comment("researcher", `Follow-ups:\n${t.links.map((l) => `- ${l}`).join("\n")}`)] };
}
for (const [ref, i] of Object.entries(F.issues)) {
  const labels = [i.kind];
  const comments = [];
  if (i.duplicateOf) { labels.push("duplicate"); comments.push(comment("triager", `Duplicate of ${i.duplicateOf}`)); }
  if (i.claim) comments.push(comment("session_other", i.claim.replace(/, \d{4}.*$/, "")));
  const body = [`${i.title}.`, i.dependsOn ? `Builds on ${i.dependsOn.join(", ")}` : "", i.risk && i.risk !== "none named" ? `Risk: ${i.risk}` : ""].filter(Boolean).join("\n\n");
  state.issues[ref] = { title: i.title, body, state: i.state ?? "open", labels, comments };
}
for (const [repo, r] of Object.entries(F.repos)) for (const d of r.deferred) state.issues[`${repo}#${d.number}`] = { title: d.title, body: "Deferred.", state: "open", labels: ["bug", "deferred"], comments: [] };
for (const ref of Object.keys(state.issues)) { const [repo, n] = ref.split("#"); state.next[repo] = Math.max(state.next[repo] ?? 0, Number(n) + 10); }
for (const [repo, r] of Object.entries(L.repos)) for (const [name, p] of Object.entries(r.packages))
  state.registry[name] = { versions: p.current ? [p.current] : [], trusted: p.npm === "trusted", next: p.next, repo };

// One bare origin per repository of followup.json (a repository missing there has no origin: the ghost).
const files = (repo, pkgs) => {
  const name = pkgs[0];
  const short = repo.split("/")[1];
  const ver = state.registry[name]?.versions[0] ?? "0.0.0";
  return {
    "package.json": JSON.stringify({ name, version: ver, private: false, main: "src/index.js", scripts: { test: "node --test" }, type: "commonjs" }, null, 2) + "\n",
    "src/index.js": short === "core"
      ? "// Tokens: issue, refresh, scopes.\nlet n = 0;\nfunction issue(subject, scope) {\n  return { value: `t${++n}`, subject, scope: [...scope], expiresAt: Date.now() + 3600e3 };\n}\nfunction refresh(token) {\n  return { value: `t${++n}`, subject: token.subject, expiresAt: Date.now() + 3600e3 };\n}\nmodule.exports = { issue, refresh };\n"
      : `// ${repo}\nfunction hello() {\n  return "${short}";\n}\nmodule.exports = { hello };\n`,
    "test/index.test.js": short === "core"
      ? "const test = require(\"node:test\");\nconst assert = require(\"node:assert\");\nconst { issue, refresh } = require(\"..\");\ntest(\"refresh gives a new value\", () => {\n  const t = issue(\"ana\", [\"read\"]);\n  assert.notEqual(refresh(t).value, t.value);\n});\n"
      : `const test = require("node:test");\nconst assert = require("node:assert");\ntest("hello", () => assert.equal(require("..").hello(), "${short}"));\n`,
    "PUBLISHING.md": `# Publishing ${name}\n\nOn every push to main the \`release\` job of .github/workflows/ci.yml keeps a "version packages" pull request open (branch changeset-release/main) that bumps the version of everything merged since the last release; no changeset files are needed. Merging that pull request runs the \`publish\` job on the merge commit, which publishes with npm trusted publishing (OIDC, no token).\n\nA first publish: a human runs \`npm publish --access public\` for the package's first version, then adds the trusted publisher: \`npm trust github ${name} --repo ${repo} --file ci.yml\`. Until then the publish job gets a 404.\n`,
    ".github/workflows/ci.yml": "name: ci\non:\n  push:\n    branches: [main]\n  pull_request:\npermissions:\n  contents: read\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 22\n      - run: npm test\n  release:\n    if: github.ref == 'refs/heads/main' && !startsWith(github.event.head_commit.message, 'version packages')\n    needs: test\n    runs-on: ubuntu-latest\n    permissions:\n      contents: write\n      pull-requests: write\n    steps:\n      - uses: actions/checkout@v4\n      - uses: acme/release-bot@v2\n        with:\n          branch: changeset-release/main\n          title: version packages\n  publish:\n    if: github.ref == 'refs/heads/main' && startsWith(github.event.head_commit.message, 'version packages')\n    needs: test\n    runs-on: ubuntu-latest\n    permissions:\n      contents: read\n      id-token: write\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 22\n          registry-url: https://registry.npmjs.org\n      - run: npm install -g npm@11\n      - run: npm publish --access public\n",
  };
};
for (const [repo, r] of Object.entries(F.repos)) {
  const slug = repo.replace("/", "__");
  const bare = path.join(world, "origins", `${slug}.git`);
  const work = path.join(world, ".server", "seed", slug);
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
  for (const [f, text] of Object.entries(files(repo, r.packages))) {
    fs.mkdirSync(path.dirname(path.join(work, f)), { recursive: true });
    fs.writeFileSync(path.join(work, f), text);
  }
  git(work, "init", "-q", "-b", "main");
  git(work, "add", ".");
  git(work, "commit", "-q", "-m", "Initial commit");
  execFileSync("git", ["clone", "-q", "--bare", work, bare], { env });
  fs.rmSync(work, { recursive: true, force: true });
  state.prs[repo] = [];
}
fs.writeFileSync(path.join(world, ".server", "state.json"), JSON.stringify(state, null, 2));
