// Bundles the prototype's run object and isolate for CellB (esbuild of the fsm checkout).
import { writeFileSync } from "node:fs";
import { build } from "/tmp/claude-0/s/481363323311/scratchpad/p687-triggers/packages/fsm-process.core/node_modules/esbuild/lib/main.js";
const bundle = async (entry) => (await build({ entryPoints: [entry], bundle: true, write: false, format: "esm",
  platform: "neutral", target: "es2022", external: ["cloudflare:*"], logLevel: "silent" })).outputFiles[0].text;
const isolate = await bundle("/tmp/claude-0/s/481363323311/scratchpad/p687-triggers/packages/fsm-process.core/proto687/workerd/isolate.ts");

writeFileSync("/tmp/claude-0/s/481363323311/scratchpad/p687-triggers/proto-cellb/project/wrangler.json", JSON.stringify({
  name: "p687", main: "../../packages/fsm-process.core/proto687/workerd/worker.ts", compatibility_date: "2025-09-01",
  durable_objects: { bindings: [{ name: "RUN", class_name: "TriggerRun" }] },
  migrations: [{ tag: "v1", new_sqlite_classes: ["TriggerRun"] }],
  worker_loaders: [{ binding: "LOADER" }],
  vars: { ISOLATE_CODE: isolate },
}, null, 2));
