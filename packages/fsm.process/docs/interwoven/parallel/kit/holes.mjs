// The six checkout cases by hand of ../../harness/holes.mjs, which keeps them to itself: taken by their text, unchanged.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { load, score, wanted } from "../../harness/cases.mjs";
import { runtime } from "./host.mjs";
import { library } from "./run.mjs";

const text = readFileSync(join(import.meta.dirname, "../../harness/holes.mjs"), "utf8");
const part = (a, b) => text.slice(text.indexOf(a), text.indexOf(b));
const { HOLES, open } = new Function(`${part("const M = 60_000", "const p = await")} ${part("const BACK =", "const all =")} return { HOLES, open };`)();
const p = await load("checkout");
const folder = process.argv[2] ?? "checkout";
const { bundles, root } = await library(folder);
const out = {};
for (const [id, c] of Object.entries(HOLES)) {
  const scenario = { id, tags: [], ...c };
  const r = await score(p, { scenario, want: p.lines(await wanted(p, scenario)) }, runtime(bundles, root));
  out[id] = r.right ? "right" : open(r) ? "right, by the other reading" : r;
}
console.log(out);
writeFileSync(join(import.meta.dirname, `../results/holes-${folder.split("/").at(-1)}.json`), `${JSON.stringify(out, null, 1)}\n`);
process.exit(0);
