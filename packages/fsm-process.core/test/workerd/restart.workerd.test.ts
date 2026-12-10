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
  workerd = await startWorkerd(dir);
  note(`  restart (${label}) ${Date.now() - t} ms`);
}

beforeAll(async () => {
  workerd = await startWorkerd(dir);
  const built = await buildLibrary({ ...expenseLibrary(), ...extraLibrary(), ...napLibrary() }, { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  await workerd.call("/directory/publish", { bundles: built.bundles satisfies ProcessBundle[] });
});
afterAll(async () => {
  (await import("node:fs")).writeFileSync("/tmp/claude-0/s/481363323311/scratchpad/restart.log", LOG.join("\n"));
  await workerd?.dispose();
});

describe("a real eviction: Miniflare restarted on persisted storage while the run waits", () => {
  it("Expense: waiting on details, restart, answer, waiting on ok, restart, answer -> completed", async () => {
    note("EXPENSE start", await park());
    await workerd.call("/runs/e1/start", { process: "Expense" });
    let { c } = await client("e1");
    expect(await until(() => has(c, "details"))).toBe(true);
    note("  before restart", (await park()).metrics);
    await restart("waiting on details");
    ({ c } = await client("e1")); // wakes the object: load() resumes the run, Collect runs again
    let t = Date.now();
    expect(await until(() => has(c, "details"))).toBe(true);
    note(`  details shown again after wake in ${Date.now() - t} ms`, (await park()).metrics);
    t = Date.now();
    expect((await answer(c, "details", { title: "Taxi", amount: 12 })).accepted).toBe(true);
    expect(await until(() => has(c, "ok"))).toBe(true);
    note(`  answer -> ok surface ${Date.now() - t} ms`, (await park()).metrics);
    await restart("waiting on ok");
    ({ c } = await client("e1"));
    expect(JSON.stringify(await answer(c, "ok", { decision: "approve" }))).toContain('"accepted":true');
    expect(await until(async () => (await statusOf("e1")) === "completed")).toBe(true);
    note("  completed", (await park()).metrics);
  });

  it("Parent awaiting child.finished of a Kid waiting on q: restart, answer -> both complete", async () => {
    await workerd.call("/runs/p1/start", { process: "Parent" });
    let { c } = await client("p1");
    expect(await until(() => has(c, "q"))).toBe(true);
    note("PARENT before restart", (await park()).metrics);
    await restart("parent waiting");
    ({ c } = await client("p1"));
    const t = Date.now();
    expect((await answer(c, "q", { n: 7 })).accepted).toBe(true);
    expect(await until(async () => (await statusOf("p1")) === "completed")).toBe(true);
    note(`  completed ${Date.now() - t} ms after answer`, (await park()).metrics);
  });

  it("generator trigger asking between yields: restart, answer -> completed", async () => {
    await workerd.call("/runs/g1/start", { process: "Gen" });
    let { c } = await client("g1");
    expect(await until(() => has(c, "q"))).toBe(true);
    await restart("gen waiting");
    ({ c } = await client("g1"));
    expect((await answer(c, "q", { n: 3 })).accepted).toBe(true);
    expect(await until(async () => (await statusOf("g1")) === "completed")).toBe(true);
    note("GEN completed", (await park()).metrics);
  });

  it("handler awaiting ask: restart, answer -> completed", async () => {
    await workerd.call("/runs/k1/start", { process: "Hand" });
    let { c } = await client("k1");
    expect(await until(() => has(c, "q"))).toBe(true);
    await restart("handler waiting");
    ({ c } = await client("k1"));
    expect((await answer(c, "q", { n: 5 })).accepted).toBe(true);
    expect(await until(async () => (await statusOf("k1")) === "completed")).toBe(true);
    note("HANDLER completed", (await park()).metrics);
  });

  it("timer only (Nap, 2 s): restart mid-wait, the alarm completes it", async () => {
    await workerd.call("/runs/n1/start", { process: "Nap" });
    await restart("nap waiting");
    expect(await until(async () => (await statusOf("n1")) === "completed", 15_000)).toBe(true);
    note("NAP completed after restart");
  });
});
