// Runs the measurement matrix, each config in its own process, `PAR` at a time.
// node bench/matrix.mjs <group...>   results -> results/<group>.jsonl (configs already there skipped)
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const DIR = "/tmp/claude-0/s/731387645006/scratchpad/proto-a";
const PAR = Number(process.env.PAR ?? 2);
const B = ["files", "mem"];
const groups = {
  length: () => {
    const out = [];
    for (const backend of B)
      for (const steps of [1000, 10000, 100000]) {
        out.push({ backend, steps, strategy: "commit" });
        out.push({ backend, steps, strategy: "entry-fan", fan: 100 });
        out.push({ backend, steps, strategy: "chunk", mode: "buffered" });
        out.push({ backend, steps, strategy: "chunk", mode: "eager" });
        out.push({ backend, steps, strategy: "entry-flat" });
      }
    return out;
  },
  depth: () => {
    const out = [];
    for (const backend of B)
      for (const depth of [10, 100])
        for (const strategy of ["commit", "entry-fan", "chunk"]) out.push({ backend, steps: 10000, depth, strategy, fan: 100 });
    return out;
  },
  width: () => {
    const out = [];
    for (const backend of B)
      for (const strategy of ["commit", "entry-fan", "chunk"]) out.push({ backend, steps: 10000, width: 1000, strategy, fan: 100 });
    return out;
  },
  baseline: () => {
    const out = [];
    for (const backend of B)
      for (const steps of [1000, 10000, 100000])
        for (const baselineK of [1, 10, 100]) out.push({ backend, steps, strategy: "chunk", baselineK });
    for (const baselineK of [1, 10, 100]) {
      out.push({ backend: "files", steps: 10000, strategy: "chunk", baselineK, width: 1000 });
      out.push({ backend: "files", steps: 10000, strategy: "chunk", baselineK, depth: 100 });
    }
    return out;
  },
  readlog: () => B.map((backend) => ({ backend, steps: 100000, strategy: "commit", readLog: true })),
};

const key = (c) => JSON.stringify(Object.keys(c).sort().map((k) => [k, c[k]]));
for (const g of process.argv.slice(2)) {
  const file = path.join(DIR, "results", `${g}.jsonl`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const seen = new Set();
  if (fs.existsSync(file))
    for (const line of fs.readFileSync(file, "utf8").split("\n").filter(Boolean)) seen.add(JSON.parse(line).key);
  const todo = groups[g]().filter((c) => !seen.has(key(c)));
  let i = 0;
  const worker = async () => {
    while (i < todo.length) {
      const c = todo[i++];
      const started = Date.now();
      const out = await new Promise((resolve) => {
        const p = spawn(process.execPath, ["--max-old-space-size=3072", path.join(DIR, "bench/run.mjs"), JSON.stringify(c)], { cwd: DIR });
        let s = "", e = "";
        p.stdout.on("data", (d) => (s += d));
        p.stderr.on("data", (d) => (e += d));
        p.on("close", (code) => resolve(code === 0 ? s.trim() : JSON.stringify({ ...c, error: e.slice(-800) })));
      });
      const rec = { key: key(c), ...JSON.parse(out.split("\n").pop()) };
      fs.appendFileSync(file, `${JSON.stringify(rec)}\n`);
      console.log(g, `${((Date.now() - started) / 1000).toFixed(0)}s`, JSON.stringify(c), rec.error ? "ERROR" : `cpu/step=${rec.cpuUsPerStep}µs steps=${rec.stepsDone}`);
    }
  };
  await Promise.all(Array.from({ length: PAR }, worker));
}
