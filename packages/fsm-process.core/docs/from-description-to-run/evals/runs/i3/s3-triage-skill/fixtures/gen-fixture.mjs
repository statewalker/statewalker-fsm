// Mirrors fixtures/tracker.json and fixtures/repo/ into processes/Triage/scripted/fixture.json,
// the only way a scripted stand-in can see the fake tracker and repo (stand-ins cannot read files).
//   node fixtures/gen-fixture.mjs   (from the work folder)
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
const here = new URL(".", import.meta.url).pathname;
const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const repoDir = join(here, "repo");
const repo = Object.fromEntries(walk(repoDir).sort().map((p) => [relative(repoDir, p), readFileSync(p, "utf8")]));
const tracker = JSON.parse(readFileSync(join(here, "tracker.json"), "utf8"));
writeFileSync(join(here, "..", "processes", "Triage", "scripted", "fixture.json"), JSON.stringify({ tracker, repo }, null, 1) + "\n");
console.log(`fixture.json: ${tracker.items.length} items, ${Object.keys(repo).length} repo files`);
