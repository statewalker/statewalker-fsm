// try.mjs <process> <folder> [scenario.json] [--dump] [--until "5 days"]: what a maker's own try.mjs calls.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { playCase } from "../../harness/host.mjs";
import { iso, ms, START } from "../../harness/time.mjs";
import { runtime } from "./host.mjs";
import { library } from "./run.mjs";

const [proc, folder, ...args] = process.argv.slice(2);
const opt = (n) => (args.includes(n) ? args.splice(args.indexOf(n), 2)[1] : undefined);
const until = opt("--until");
const dump = args.includes("--dump");
try {
  const { bundles, root } = await library(folder);
  const scenario = JSON.parse(readFileSync(join(folder, args.find((a) => !a.startsWith("--")) ?? "examples/1.json"), "utf8"));
  const { play, silent } = await import(`../../processes/${proc}/world.mjs`);
  const seen = await Promise.race([
    playCase({ play, silent, scenario: { ...scenario, ...(until ? { until: START + ms(until) } : {}) }, runtime: runtime(bundles, root) }),
    new Promise((_, no) => setTimeout(() => no(new Error("it does not come to rest within 60 seconds")), 60_000)),
  ]);
  const all = [
    ...seen.heard.map((e) => ({ at: e.at, text: `-> ${e.type} ${JSON.stringify(e.payload)}` })),
    ...seen.records.map((r) => ({ at: r.at, text: `   ${r.op} ${JSON.stringify(r.input)}${Object.keys(r.answer).length > 1 || !r.answer.ok ? ` = ${JSON.stringify(r.answer)}` : ""}` })),
  ].sort((a, b) => a.at - b.at);
  const lines = all.map((x) => `${iso(x.at)} ${x.text}`);
  console.log((lines.length > 260 ? [...lines.slice(0, 200), `… ${lines.length - 260} lines …`, ...lines.slice(-60)] : lines).join("\n"));
  for (const p of new Set(seen.problems)) console.log(`PROBLEM: ${p}`);
  const failed = seen.dump.filter((l) => / failed /.test(l));
  for (const l of failed) console.log(`PROBLEM: a process failed: ${l}`);
  if (dump) console.log(seen.dump.join("\n").slice(0, 20000));
} catch (e) {
  console.log(`PROBLEM: ${String(e.stack ?? e).split("\n").slice(0, 12).join("\n")}`);
}
process.exit(0);
