// Writes ws/tracker/issues.json, ws/origins/<owner>__<repo>.git and .server/{registry,trust}.json
// from the fake's JSON (argv[2]). Runs in the fixtures copy.
import { execSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const fake = JSON.parse(readFileSync(process.argv[2], "utf8"));
const here = resolve(".");
const sh = (c, cwd) => execSync(c, { cwd, stdio: ["ignore", "pipe", "pipe"] });

const issues = {};
for (const [ref, t] of Object.entries(fake.tickets)) {
  const links = ref === "acme/planning#1" ? ["acme/core#12"] : [];
  issues[ref] = { kind: "ticket", title: t.title, body: t.kind === "wayfinder" ? "Wayfinder ticket." : "Root ticket.", labels: t.kind === "wayfinder" ? ["wayfinder"] : [], state: "open", comments: links.map((l) => ({ by: "research", body: `Follow-up: ${l}` })) };
}
for (const [ref, i] of Object.entries(fake.issues)) {
  const body = [`${i.kind === "bug" ? "Bug" : "Feature"}: ${i.title}.`, i.notes ? `Notes: ${i.notes}.` : "", i.duplicateOf ? `Same failure as ${i.duplicateOf}.` : ""].filter(Boolean).join("\n");
  issues[ref] = { kind: i.kind, title: i.title, body, state: i.state, labels: [i.kind], ...(i.claim ? { claim: i.claim } : {}), comments: [] };
}
for (const [repo, r] of Object.entries(fake.repos))
  for (const b of r.deferredBugs) issues[b] = { kind: "bug", title: `deferred bug of ${repo}`, body: "Deferred.", state: "open", labels: ["bug", "deferred"], comments: [] };
mkdirSync("ws/tracker", { recursive: true });
writeFileSync("ws/tracker/issues.json", JSON.stringify(issues, null, 2));
writeFileSync("ws/tracker/log.jsonl", "");

const code = {
  "acme/core": `// @acme/core: arithmetic helpers.\nfunction add(a, b) {\n  return Math.abs(a) + Math.abs(b);\n}\n\nmodule.exports = { add };\n`,
};
const test = {
  "acme/core": `const assert = require("node:assert");\nconst { add } = require("./index.js");\nassert.strictEqual(add(2, 3), 5);\nconsole.log("ok");\n`,
};
const registry = {};
const trust = {};
mkdirSync("ws/origins", { recursive: true });
for (const [repo, r] of Object.entries(fake.repos)) {
  if (r.published) registry[r.package] = [r.version];
  if (r.trusted) trust[r.package] = true;
  if (!r.origin) continue;
  const d = mkdtempSync(join(tmpdir(), "origin-"));
  writeFileSync(join(d, "package.json"), JSON.stringify({ name: r.package, version: r.version, main: "index.js" }, null, 2) + "\n");
  writeFileSync(join(d, "index.js"), code[repo] ?? `module.exports = {};\n`);
  writeFileSync(join(d, "test.js"), test[repo] ?? `console.log("ok");\n`);
  writeFileSync(join(d, "test.sh"), "set -e\nnode test.js\n");
  if (r.release === "changesets") {
    mkdirSync(join(d, ".github/workflows"), { recursive: true });
    writeFileSync(join(d, ".github/workflows/ci.yml"), `name: ci\non: [push, pull_request]\njobs:\n  test:\n    steps: [ { run: sh test.sh } ]\n  publish:\n    if: github.ref == 'refs/heads/main'\n    steps: [ { run: npm publish --provenance } ]\n`);
    writeFileSync(join(d, "PUBLISHING.md"), `# Publishing ${r.package}\n\n- **Version PR**: from \`origin/main\`, on the branch \`version-packages\`, raise \`version\` in package.json (minor for features, patch for bugs) and add a CHANGELOG.md entry; open it titled "version packages".\n- **Publish job**: \`publish\` in .github/workflows/ci.yml runs on the merge commit on main (\`forge job ${repo} publish <sha>\`) and publishes package.json's version through npm trusted publishing.\n- **First publish**: a brand-new package is published once by hand by a maintainer (\`npm publish --access public\`), who then adds its trusted publisher (\`npm trust github ${r.package} --repo ${repo} --workflow ci.yml\`).\n`);
  }
  sh(`git init -q -b main && git add -A && git -c user.name=fake -c user.email=fake@example.invalid commit -q -m "initial"`, d);
  sh(`git clone -q --bare ${d} ${join(here, "ws/origins", repo.replace("/", "__") + ".git")}`);
}
mkdirSync(".server", { recursive: true });
writeFileSync(".server/registry.json", JSON.stringify(registry, null, 2));
writeFileSync(".server/trust.json", JSON.stringify(trust, null, 2));
