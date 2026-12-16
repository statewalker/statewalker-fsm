#!/bin/sh
# Builds the fakes in this fresh copy from the stand-ins' JSON (so the two cannot drift):
# tracker/ (issues, tickets, pulls), repos/<name>/ (git repositories), npm/registry.json, ci/ scripts.
set -e
node - "$WORK/processes/Followup/scripted/tracker.json" "$WORK/processes/Lane/scripted/repos.json" <<'JS'
const fs = require("fs"); const cp = require("child_process");
const T = JSON.parse(fs.readFileSync(process.argv[2])); const R = JSON.parse(fs.readFileSync(process.argv[3]));
const f = (ref) => ref.replace("/", "__").replace("#", "__") + ".json";
for (const d of ["tracker/issues", "tracker/tickets", "tracker/pulls", "repos", "npm", "ci"]) fs.mkdirSync(d, { recursive: true });
for (const [ref, t] of Object.entries(T.tickets))
  fs.writeFileSync("tracker/tickets/" + f(ref), JSON.stringify({ ref, title: t.title, wayfinder: t.wayfinder, labels: [], comments: [{ body: "Follow-ups: " + t.links.join(" ") }] }, null, 2));
for (const [ref, i] of Object.entries(T.issues))
  fs.writeFileSync("tracker/issues/" + f(ref), JSON.stringify({ ref, ...i, labels: [i.kind], comments: [] }, null, 2));
for (const [repo, r] of Object.entries(R.repos))
  for (const b of r.deferredBugs) fs.writeFileSync("tracker/issues/" + f(b.ref), JSON.stringify({ ref: b.ref, title: b.title, kind: "bug", state: "open", claim: null, labels: ["bug", "deferred"], comments: [] }, null, 2));
const registry = {};
for (const [repo, r] of Object.entries(R.repos)) {
  const dir = "repos/" + repo.split("/")[1]; fs.mkdirSync(dir + "/test", { recursive: true }); fs.mkdirSync(dir + "/src", { recursive: true });
  const pkg = r.packages[0];
  fs.writeFileSync(dir + "/package.json", JSON.stringify({ name: pkg.name, version: pkg.version, type: "module" }, null, 2));
  fs.writeFileSync(dir + "/PUBLISHING.md", `# Publishing\n\nchangesets opens a "version packages" pull request on main. Merging it runs the \`publish\` job (ci.yml) on the merge commit, which publishes through npm trusted publishing.\n\nFirst publish: a human publishes the first version by hand and adds the npm trusted publisher for ${repo}.\n`);
  fs.writeFileSync(dir + "/ci.sh", "#!/bin/sh\nnode --test test/\n");
  fs.writeFileSync(dir + "/src/index.js", "export const ok = () => true;\n");
  for (const [path, text] of Object.entries(r.files ?? {})) fs.writeFileSync(dir + "/" + path, text);
  fs.writeFileSync(dir + "/test/index.test.js", "import { test } from 'node:test';\nimport assert from 'node:assert';\nimport { ok } from '../src/index.js';\ntest('ok', () => assert.ok(ok()));\n");
  cp.execSync("git init -q -b main && git add . && git -c user.email=fake@example.com -c user.name=fake commit -qm init", { cwd: dir });
  if (pkg.published) registry[pkg.name] = { versions: [pkg.version], trustedPublishers: pkg.trusted ? [repo] : [] };
}
fs.writeFileSync("npm/registry.json", JSON.stringify(registry, null, 2));
fs.writeFileSync("ci/publish.mjs", `import fs from "fs"; const repo = process.argv[2]; const reg = new URL("../npm/registry.json", import.meta.url);
const R = JSON.parse(fs.readFileSync(reg)); const pkg = JSON.parse(fs.readFileSync(new URL("../repos/" + repo.split("/")[1] + "/package.json", import.meta.url)));
const e = R[pkg.name]; if (!e || !e.trustedPublishers.includes(repo)) { console.log("404 " + pkg.name); process.exit(1); }
if (!e.versions.includes(pkg.version)) e.versions.push(pkg.version); fs.writeFileSync(reg, JSON.stringify(R, null, 2)); console.log("published " + pkg.name + "@" + pkg.version);\n`);
fs.writeFileSync("ci/npm-view.mjs", `import fs from "fs"; const R = JSON.parse(fs.readFileSync(new URL("../npm/registry.json", import.meta.url)));
const e = R[process.argv[2]]; if (!e) { console.log("404 Not Found"); process.exit(1); } console.log(JSON.stringify({ name: process.argv[2], versions: e.versions }));\n`);
JS
