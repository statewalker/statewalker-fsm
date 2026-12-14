// Prints results/<group>.jsonl as a markdown table: node bench/table.mjs length
import fs from "node:fs";
const g = process.argv[2];
const rows = fs.readFileSync(`/tmp/claude-0/s/731387645006/scratchpad/proto-a/results/${g}.jsonl`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const name = (r) => (r.baselineK ? `baseline K=${r.baselineK}` : r.strategy === "chunk" ? `chunk/${r.mode}` : r.strategy);
const cols = ["backend", "design", "steps", "depth", "width", "cpu µs/step", "store B/step", "work B/step", "stored MB", "objects", "peak MB", "trees loaded"];
console.log(`| ${cols.join(" | ")} |\n|${cols.map(() => "---").join("|")}|`);
rows.sort((a, b) => a.backend.localeCompare(b.backend) || name(a).localeCompare(name(b)) || a.steps - b.steps);
for (const r of rows) {
  if (r.error) { console.log(`| ${r.backend} | ${name(r)} | ${r.steps} | ERROR ${r.error.slice(-120).replace(/\n/g, " ")} |`); continue; }
  console.log(`| ${[r.backend, name(r), r.capped ? `${r.stepsDone} of ${r.steps} (cap)` : r.steps, r.depth, r.width, r.cpuUsPerStep, r.bytesPerStep, r.workBytesPerStep || "", (r.storedBytes / 1048576).toFixed(1), r.objects, r.peakHeapMB, r.treesLoaded].join(" | ")} |`);
}
