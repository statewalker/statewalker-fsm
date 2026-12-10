import { ClientStub } from "@statewalker/shared-views";
import { afterAll, beforeAll, expect, it } from "vitest";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import { buildLibrary, type ProcessBundle } from "../../src/index.ts";
import { connectChannels, nodeBundler } from "../../src/node/index.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";
let workerd: Workerd;
const LOG: string[] = [];
beforeAll(async () => {
  workerd = await startWorkerd();
  const built = await buildLibrary(expenseLibrary(), { bundler: nodeBundler() });
  await workerd.call("/directory/publish", { bundles: built.bundles satisfies ProcessBundle[] });
});
afterAll(async () => {
  (await import("node:fs")).writeFileSync("/tmp/claude-0/s/481363323311/scratchpad/bisect.log", LOG.join("\n"));
  await workerd?.dispose();
});
const until = async (cond: () => boolean, ms = 5000) => { const e = Date.now() + ms; while (Date.now() < e && !cond()) await new Promise((r) => setTimeout(r, 20)); return cond(); };
const variants: [string, Record<string, unknown>, boolean][] = [
  ["park, abort stub on, with ws client", { noAbort: false, holdMs: 0 }, true],
  ["park, abort stub OFF, with ws client", { noAbort: true, holdMs: 0 }, true],
  ["park, abort stub OFF, no client", { noAbort: true, holdMs: 0 }, false],
];
let n = 0;
for (const [label, cfg, withClient] of variants) {
  it(label, async () => {
    const run = `b${++n}`;
    await workerd.call("/park", cfg);
    await workerd.call(`/runs/${run}/start`, { process: "Expense" });
    if (withClient) {
      const conn = await connectChannels(await webSocketTo(workerd, `/runs/${run}/connect`));
      const c = new ClientStub("t");
      c.connect(await conn.open(`a2ui:${run}`));
      expect(await until(() => c.surfaceIds().some((id) => id.endsWith("/details")))).toBe(true);
    } else await new Promise((r) => setTimeout(r, 500));
    const m = await workerd.call("/park", {});
    const t = Date.now();
    let res = "evicted";
    try { await workerd.evict("RUN", run); } catch (e) { res = String(e).slice(0, 70); }
    LOG.push(`${label}: ${res} in ${Date.now() - t} ms; metrics ${JSON.stringify((m as { metrics: unknown }).metrics)}`);
  }, 60_000);
}
