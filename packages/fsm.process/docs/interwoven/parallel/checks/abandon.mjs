// Check b with the engine's own host: one host is abandoned right after the shared change, another opens the run.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { singleUserPolicy } from "../../../../src/index.ts";
import { createNodeHost } from "../../../../src/node/index.ts";
import { library } from "../kit/run.mjs";

const { bundles, root } = await library(new URL("small", import.meta.url).pathname);
const actor = { kind: "service", id: "host" };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const words = ["pay", "cancel", "drop"];
const found = {};
await Promise.all(Array.from({ length: 24 }, async (_, i) => {
  await pause(i * 40);
  const home = mkdtempSync(join(tmpdir(), "abandon-"));
  const open = () => createNodeHost({ home, actor, policy: singleUserPolicy(actor), lease: { ttl: 400 } });
  const send = (r, id, payload) => r.handle.sendEvent({ type: "event", payload: { id, payload } }, { actor });
  const at = (r) => Object.fromEntries(r.handle.snapshot().filter((x) => x.process === "Decider").map((x) => [x.variables.id, x.machine.path.at(-1)]));
  const a = await open();
  await a.publish(bundles);
  const ra = await a.start(root, { runId: "r" });
  await send(ra, "e1", { children: words.map((w) => ["Decider", { id: w, word: w }]) });
  while (Object.values(at(ra)).filter((s) => s === "Wait").length < 3) await pause(5);
  await send(ra, "e2", { values: ["go"] });
  await pause(i * 2); // 0 to 46 ms later: before, between and after the reactions
  await a.abandon("r");
  const b = await open();
  let rb;
  while (!rb) rb = await b.open("r").catch((e) => { if (e.name !== "RunLockedError") throw e; return pause(50); });
  const there = Object.values(at(rb)).sort().join(" ");
  await send(rb, "e2", { values: ["go"] }); // delivered again, as nobody said it was done
  for (let k = 0; k < 100 && !Object.values(at(rb)).every((s) => s === "Won" || s === "Lost"); k++) await pause(20);
  const key = Object.values(at(rb)).sort().join(" ");
  found[key] = [...(found[key] ?? []), there];
  await Promise.all([a.close().catch(() => {}), b.close()]);
  rmSync(home, { recursive: true, force: true });
}));
for (const [k, l] of Object.entries(found)) console.log(l.length, "ended:", k, "| found by the second host at:", JSON.stringify(l.reduce((s, x) => ({ ...s, [x]: (s[x] ?? 0) + 1 }), {})));
process.exit(0);
