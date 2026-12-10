// proto-b: a run waiting on a person's answer must hibernate, and resume after eviction.
import { ClientStub } from "@statewalker/shared-views";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import { buildLibrary, type ProcessBundle } from "../../src/index.ts";
import { type Connection, connectChannels, nodeBundler } from "../../src/node/index.ts";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

let workerd: Workerd;
const dir = mkdtempSync(join("/tmp/claude-0/s/481363323311/scratchpad", "persist-"));
const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const LOG: string[] = [];
const note = (...a: unknown[]) => LOG.push(a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "));
function extraLibrary(): Record<string, string> {
  const ask1 = (key: string, extra = {}) => ({
    key,
    description: key,
    outcome: "Done.",
    events: { done: "Done." },
    asks: {
      q: {
        kind: "questions",
        message: "Say",
        schema: { type: "object", properties: { n: { type: "number" } }, required: ["n"] },
      },
    },
    ...extra,
  });
  return {
    // Child: asks q, ends.
    "Kid/process.json": file({ name: "Kid", version: 1, description: "A child." }),
    "Kid/process.fsm.json": file({
      key: "Kid", description: "Kid", outcome: "Done.",
      transitions: [["", "*", "Ask"], ["Ask", "done", ""]],
      states: [ask1("Ask")],
    }),
    "Kid/triggers/t.ts": `export async function Ask(ctx: any) { ctx.variables.n = (await ctx.ask("q")).value.n; return "done"; }\n`,
    // Parent: spawns Kid, awaits its end.
    "Parent/process.json": file({ name: "Parent", version: 1, description: "A parent." }),
    "Parent/process.fsm.json": file({
      key: "Parent", description: "Parent", outcome: "Done.",
      transitions: [["", "*", "Wait"], ["Wait", "done", ""]],
      states: [{ key: "Wait", description: "Wait", outcome: "Done.", events: { done: "Done." } }],
    }),
    "Parent/triggers/t.ts": `export async function Wait(ctx: any) { const c = await ctx.spawn("Kid"); const r = await c.finished; ctx.variables.kid = r; return "done"; }\n`,
    // Gen: a generator trigger asking between yields.
    "Gen/process.json": file({ name: "Gen", version: 1, description: "A generator." }),
    "Gen/process.fsm.json": file({
      key: "Gen", description: "Gen", outcome: "Done.",
      transitions: [["", "*", "Ask"], ["Ask", "done", ""]],
      states: [ask1("Ask")],
    }),
    "Gen/triggers/t.ts": `export async function* Ask(ctx: any) { ctx.log("gen start"); const a = await ctx.ask("q"); ctx.variables.n = a.value.n; yield "done"; }\n`,
    // Hand: a handler awaiting ask.
    "Hand/process.json": file({ name: "Hand", version: 1, description: "A handler asks." }),
    "Hand/process.fsm.json": file({
      key: "Hand", description: "Hand", outcome: "Done.",
      transitions: [["", "*", "Ask"], ["Ask", "done", ""]],
      states: [ask1("Ask", { outputs: { variables: [{ name: "n", description: "N." }] } })],
    }),
    "Hand/handlers/actions/h.ts": `export async function Ask(ctx: any) { const a = await ctx.ask("q"); ctx.variables.n = a.value.n; }\n`,
    "Hand/triggers/t.ts": `export function Ask(ctx: any) { return ctx.variables.n ? "done" : undefined; }\n`,
  };
}


function napLibrary(): Record<string, string> {
  return {
    "Nap/process.json": file({ name: "Nap", version: 1, description: "Wait a moment." }),
    "Nap/process.fsm.json": file({
      key: "Nap", description: "Wait a moment.", outcome: "Waited.",
      transitions: [["", "*", "Wait"], ["Wait", "done", ""]],
      states: [{ key: "Wait", description: "Wait.", outcome: "Waited.", after: { "2s": "done" }, events: { done: "The time is up." } }],
    }),
    "Nap/triggers/wait.ts": "export function Wait() {}\n",
  };
}
const until = async (cond: () => boolean | Promise<boolean>, ms = 8_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await cond()) return true;
    await new Promise((r) => setTimeout(r, 20));
  }
  return cond();
};
type IndexEntry = { run: string; status: string };
const statusOf = async (run: string) =>
  (await workerd.call<IndexEntry[]>("/directory/runs", {})).find((e) => e.run === run)?.status;
const park = (config: Record<string, unknown> = {}) => workerd.call<{ metrics: unknown }>("/park", config);
async function client(run: string) {
  const connection = await connectChannels(await webSocketTo(workerd, `/runs/${run}/connect`));
  const c = new ClientStub("tester");
  c.connect(await connection.open(`a2ui:${run}`));
  return { connection, c };
}
const has = (c: ClientStub, key: string) => c.surfaceIds().some((id) => id.endsWith(`/${key}`) && c.version(id) !== undefined);
async function answer(c: ClientStub, key: string, value: unknown) {
  expect(await until(() => has(c, key))).toBe(true);
  const id = c.surfaceIds().find((id) => id.endsWith(`/${key}`)) as string;
  return c.write(id, "/answer", { action: "accept", value });
}
async function restart(label: string) {
  const t = Date.now();
  await workerd.dispose();
  workerd = await startWorkerd();
  note(`  restart (${label}) ${Date.now() - t} ms`);
}

beforeAll(async () => {
  workerd = await startWorkerd();
  const built = await buildLibrary({ ...expenseLibrary(), ...extraLibrary(), ...napLibrary() }, { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  await workerd.call("/directory/publish", { bundles: built.bundles satisfies ProcessBundle[] });
});
afterAll(async () => {
  (await import("node:fs")).writeFileSync("/tmp/claude-0/s/481363323311/scratchpad/measure.log", LOG.join("\n"));
  await workerd?.dispose();
});


const answerLatency = async (run: string) => {
  const { c } = await client(run);
  expect(await until(() => has(c, "details"))).toBe(true);
  const t = Date.now();
  await answer(c, "details", { title: "Taxi", amount: 12 });
  expect(await until(() => has(c, "ok"))).toBe(true);
  return { ms: Date.now() - t, c };
};
it("b1 hybrid (hold the continuation) vs replay: latency, re-runs, eviction", async () => {
  for (const [label, cfg] of [["replay (holdMs 0)", { holdMs: 0 }], ["continuation held (holdMs 60 s)", { holdMs: 60_000 }]] as const) {
    await park(cfg);
    const lat: number[] = [];
    for (let i = 0; i < 5; i++) {
      const run = `m${label.length}x${i}`;
      await workerd.call(`/runs/${run}/start`, { process: "Expense" });
      lat.push((await answerLatency(run)).ms);
    }
    note(label, "answer->next surface ms", lat, (await park(cfg)).metrics);
    const run = `m${label.length}ev`;
    await workerd.call(`/runs/${run}/start`, { process: "Expense" });
    const { c } = await client(run);
    expect(await until(() => has(c, "details"))).toBe(true);
    const t = Date.now();
    let r = "evicted";
    try { await workerd.evict("RUN", run); } catch (e) { r = String(e).slice(0, 60); }
    note(label, "evict while waiting:", r, Date.now() - t, "ms");
  }
  await park({ holdMs: 0 });
  await workerd.call("/runs/nap1/start", { process: "Nap" });
  const t = Date.now();
  await workerd.evict("RUN", "nap1");
  note("Nap (2 s timer) evict took", Date.now() - t, "ms; status right after:", await statusOf("nap1"));
  expect(await until(async () => (await statusOf("nap1")) === "completed")).toBe(true);
}, 120_000);
