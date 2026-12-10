import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Miniflare } from "miniflare";
import { afterAll, beforeAll, expect, it } from "vitest";

let mf: Miniflare;
beforeAll(async () => {
  mf = new Miniflare({
    name: "probe",
    modules: [{ type: "ESModule", path: "w.js", contents: readFileSync(fileURLToPath(new URL("./probe-worker.js", import.meta.url)), "utf8") }],
    compatibilityDate: "2025-09-01",
    durableObjects: { PROBE: { className: "Probe", useSQLite: true } },
    workerLoaders: { LOADER: {} },
  });
  await mf.ready;
});
afterAll(() => mf?.dispose());
const get = async (name: string, op: string) => (await (await mf.dispatchFetch(`http://x/${name}/${op}`)).json()) as { boot: number; out: unknown };
const evict = async (name: string) => {
  const t = Date.now();
  try { await mf.unsafeEvictDurableObject("probe", "Probe", { name, webSockets: "hibernate" }); return `evicted (${Date.now() - t} ms)`; }
  catch (e) { return `REFUSED after ${Date.now() - t} ms: ${String(e).slice(0, 80)}`; }
};

it("probes what keeps a DO from evicting, and what survives eviction in the loaded isolate", async () => {
  const log: string[] = [];
  const L = (s: string, v: unknown) => log.push(`${s}: ${JSON.stringify(v)}`);
  L("ping (loaded isolate) start", (await get("a0", "ping")).out);
  L("control: idle DO evict", await evict("a0"));
  await get("b9", "p9");
  await new Promise((r) => setTimeout(r, 200));
  L("P9 park2 then resume from a new request, NO eviction", await get("b9", "p9resume"));
  L("P9 ping", (await get("a0", "ping")).out);
  await get("b8", "p8");
  L("P8 DO holds a dup()ed FUNCTION stub from the loaded isolate", await evict("b8"));
  L("P8 call after", await get("b8", "p8call"));
  (await import("node:fs")).writeFileSync("/tmp/claude-0/s/481363323311/scratchpad/probe2.log", log.join("\n"));
  expect(true).toBe(true);
}, 600_000);
