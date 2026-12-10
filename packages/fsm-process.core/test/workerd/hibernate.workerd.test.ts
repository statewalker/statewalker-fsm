// proto-b: a run waiting on a person's answer must hibernate, and resume after eviction.
import { ClientStub } from "@statewalker/shared-views";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import { buildLibrary, type ProcessBundle } from "../../src/index.ts";
import { type Connection, connectChannels, nodeBundler } from "../../src/node/index.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

let workerd: Workerd;
const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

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

beforeAll(async () => {
  workerd = await startWorkerd();
  const built = await buildLibrary({ ...expenseLibrary(), ...extraLibrary() }, { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  await workerd.call("/directory/publish", { bundles: built.bundles satisfies ProcessBundle[] });
});
const LOG: string[] = [];
const note = (...a: unknown[]) => LOG.push(a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "));
const park = (config: Record<string, unknown> = {}) => workerd.call<{ metrics: unknown }>("/park", config);
afterAll(async () => {
  (await import("node:fs")).writeFileSync("/tmp/claude-0/s/481363323311/scratchpad/hibernate.log", LOG.join("\n"));
  await workerd?.dispose();
});

const until = async (cond: () => boolean | Promise<boolean>, ms = 5_000) => {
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
async function connect(run: string): Promise<Connection> {
  return connectChannels(await webSocketTo(workerd, `/runs/${run}/connect`));
}
async function answer(client: ClientStub, key: string, value: unknown) {
  expect(await until(() => client.surfaceIds().some((id) => id.endsWith(`/${key}`) && client.version(id) !== undefined))).toBe(true);
  const id = client.surfaceIds().find((id) => id.endsWith(`/${key}`)) as string;
  const out = await client.write(id, "/answer", { action: "accept", value });
  return out;
}
async function evictTimed(run: string) {
  const t = Date.now();
  try {
    await workerd.evict("RUN", run);
    return { ok: true, ms: Date.now() - t };
  } catch (e) {
    return { ok: false, ms: Date.now() - t, error: String(e).slice(0, 160) };
  }
}

describe("hibernation while waiting on a person", () => {
  it("Expense waiting on details evicts, and completes when answered after eviction", async () => {
    await workerd.call("/runs/e1/start", { process: "Expense" });
    const connection = await connect("e1");
    const client = new ClientStub("tester");
    client.connect(await connection.open("a2ui:e1"));
    expect(await until(() => client.surfaceIds().some((id) => id.endsWith("/details")))).toBe(true);
    const ev = await evictTimed("e1");
    note("EXPENSE evict", ev);
    expect(ev.ok).toBe(true);
    const t0 = Date.now();
    const out = await answer(client, "details", { title: "Taxi", amount: 12 });
    note("EXPENSE details answered after eviction in", Date.now() - t0, "ms", JSON.stringify(out).slice(0, 200));
    expect(out.accepted).toBe(true);
    const ev2 = await evictTimed("e1");
    note("EXPENSE evict 2 (waiting on ok)", ev2);
    const approved = await answer(client, "ok", { decision: "approve" });
    expect(JSON.stringify(approved)).toContain('"accepted":true');
    expect(await until(async () => (await statusOf("e1")) === "completed")).toBe(true);
    await connection.close();
  });

  it("a parent awaiting child.finished evicts, and completes", async () => {
    await workerd.call("/runs/p1/start", { process: "Parent" });
    const connection = await connect("p1");
    const client = new ClientStub("tester");
    client.connect(await connection.open("a2ui:p1"));
    expect(await until(() => client.surfaceIds().some((id) => id.endsWith("/q")))).toBe(true);
    const ev = await evictTimed("p1");
    note("PARENT evict", ev);
    expect(ev.ok).toBe(true);
    const out = await answer(client, "q", { n: 7 });
    expect(out.accepted).toBe(true);
    expect(await until(async () => (await statusOf("p1")) === "completed")).toBe(true);
    await connection.close();
  });

  it("a generator trigger awaiting ask evicts, and completes", async () => {
    await workerd.call("/runs/g1/start", { process: "Gen" });
    const connection = await connect("g1");
    const client = new ClientStub("tester");
    client.connect(await connection.open("a2ui:g1"));
    expect(await until(() => client.surfaceIds().some((id) => id.endsWith("/q")))).toBe(true);
    const ev = await evictTimed("g1");
    note("GEN evict", ev);
    expect(ev.ok).toBe(true);
    const out = await answer(client, "q", { n: 3 });
    expect(out.accepted).toBe(true);
    expect(await until(async () => (await statusOf("g1")) === "completed")).toBe(true);
    await connection.close();
  });

  it("a handler awaiting ask evicts, and completes", async () => {
    await workerd.call("/runs/k1/start", { process: "Hand" });
    const connection = await connect("k1");
    const client = new ClientStub("tester");
    client.connect(await connection.open("a2ui:k1"));
    expect(await until(() => client.surfaceIds().some((id) => id.endsWith("/q")))).toBe(true);
    const ev = await evictTimed("k1");
    note("HANDLER evict", ev);
    expect(ev.ok).toBe(true);
    const out = await answer(client, "q", { n: 5 });
    expect(out.accepted).toBe(true);
    expect(await until(async () => (await statusOf("k1")) === "completed")).toBe(true);
    await connection.close();
  });
});
