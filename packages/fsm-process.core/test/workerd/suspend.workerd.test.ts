// statewalker-fsm#107 prototype: a run waiting only on people (asks, a child's end) must let its
// object hibernate (evict), and resume correctly when the answer comes after the eviction.
import { ClientStub } from "@statewalker/shared-views";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import { buildLibrary, type ProcessBundle } from "../../src/index.ts";
import { type Connection, connectChannels, nodeBundler } from "../../src/node/index.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

let workerd: Workerd;
const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const q = (title: string) => ({
  kind: "questions",
  message: title,
  schema: { type: "object", properties: { x: { type: "number" } }, required: ["x"] },
});

/** One-state process `name` with `asks`, and its code files. */
function lib(
  name: string,
  states: unknown[],
  transitions: unknown[],
  code: Record<string, string>,
  spawns?: string[],
) {
  const out: Record<string, string> = {
    [`${name}/process.json`]: file({ name, version: 1, description: name }),
    [`${name}/process.fsm.json`]: file({
      key: name,
      description: name,
      outcome: "Done.",
      transitions,
      states,
    }),
  };
  for (const [path, text] of Object.entries(code)) out[`${name}/${path}`] = text;
  void spawns;
  return out;
}

function library(): Record<string, string> {
  return {
    ...expenseLibrary(),
    ...lib(
      "Nap4",
      [{ key: "Wait", events: { done: "Done." }, after: { "4s": "done" } }],
      [
        ["", "*", "Wait"],
        ["Wait", "done", ""],
      ],
      { "triggers/wait.ts": "export function Wait() {}\n" },
    ),
    // A trigger counts its runs before asking.
    ...lib(
      "Count",
      [{ key: "Ask", events: { done: "Done." }, asks: { q: q("Q") } }],
      [
        ["", "*", "Ask"],
        ["Ask", "done", ""],
      ],
      {
        "triggers/ask.ts": [
          "export async function Ask(ctx: any) {",
          "  ctx.variables.runs = (ctx.variables.runs ?? 0) + 1;",
          "  ctx.variables.got = (await ctx.ask('q')).value.x;",
          "  return 'done';",
          "}",
          "",
        ].join("\n"),
      },
    ),
    // A parent awaits the end of a child that asks.
    ...lib(
      "Boss",
      [{ key: "Delegate", spawns: ["Kid"], events: { next: "Next." } }],
      [
        ["", "*", "Delegate"],
        ["Delegate", "next", ""],
      ],
      {
        "triggers/delegate.ts": [
          "export async function Delegate(ctx: any) {",
          "  ctx.variables.runs = (ctx.variables.runs ?? 0) + 1;",
          "  const kid = await ctx.spawn('Kid');",
          "  const end = await kid.finished;",
          "  ctx.variables.kid = end.status;",
          "  return 'next';",
          "}",
          "",
        ].join("\n"),
      },
    ),
    ...lib(
      "Kid",
      [{ key: "KAsk", events: { done: "Done." }, asks: { kq: q("KQ") } }],
      [
        ["", "*", "KAsk"],
        ["KAsk", "done", ""],
      ],
      {
        "triggers/kask.ts":
          "export async function KAsk(ctx: any) {\n  await ctx.ask('kq');\n  return 'done';\n}\n",
      },
    ),
    // A handler awaits an ask; the trigger proposes once the handler stored the answer.
    ...lib(
      "Hand",
      [{ key: "HAsk", events: { done: "Done." }, asks: { hq: q("HQ") }, outputs: { variables: [{ name: "got", description: "x" }] } }],
      [
        ["", "*", "HAsk"],
        ["HAsk", "done", ""],
      ],
      {
        "handlers/actions/hask.ts": [
          "export async function HAsk(ctx: any) {",
          "  ctx.variables.runs = (ctx.variables.runs ?? 0) + 1;",
          "  ctx.variables.got = (await ctx.ask('hq')).value.x;",
          "}",
          "",
        ].join("\n"),
        "triggers/hask.ts":
          "export function HAsk(ctx: any) {\n  return ctx.variables.got !== undefined ? 'done' : undefined;\n}\n",
      },
    ),
    // A generator trigger asks twice before it yields.
    ...lib(
      "Gen",
      [{ key: "GAsk", events: { done: "Done." }, asks: { ga: q("GA"), gb: q("GB") } }],
      [
        ["", "*", "GAsk"],
        ["GAsk", "done", ""],
      ],
      {
        "triggers/gask.ts": [
          "export async function* GAsk(ctx: any) {",
          "  ctx.variables.runs = (ctx.variables.runs ?? 0) + 1;",
          "  ctx.variables.a = (await ctx.ask('ga')).value.x;",
          "  ctx.variables.runsB = (ctx.variables.runsB ?? 0) + 1;",
          "  ctx.variables.b = (await ctx.ask('gb')).value.x;",
          "  yield 'done';",
          "}",
          "",
        ].join("\n"),
      },
    ),
  };
}

beforeAll(async () => {
  workerd = await startWorkerd();
  const built = await buildLibrary(library(), { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  await workerd.call("/directory/publish", { bundles: built.bundles satisfies ProcessBundle[] });
});
afterAll(() => workerd?.dispose());

const until = async (cond: () => boolean | Promise<boolean>, ms = 5_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await cond()) return true;
    await new Promise((r) => setTimeout(r, 20));
  }
  return cond();
};
const statusOf = async (run: string) =>
  (await workerd.call<{ run: string; status: string }[]>("/directory/runs", {})).find(
    (e) => e.run === run,
  )?.status;
const variablesOf = async (run: string) =>
  (await workerd.call<{ variables: Record<string, unknown> }[]>(`/runs/${run}/snapshot`))?.[0]
    ?.variables;

/** Evicts; returns the refusal message, or "ok". */
const evict = async (run: string) => {
  const t = Date.now();
  if (run.startsWith("b-") && !run.startsWith("b-n") && !run.startsWith("b-e")) return "skipped";
  try {
    await workerd.evict("RUN", run);
    return `ok (${Date.now() - t} ms)`;
  } catch (error) {
    return `refused: ${(error as Error).message}`;
  }
};

async function client(run: string) {
  const connection: Connection = connectChannels(
    await webSocketTo(workerd, `/runs/${run}/connect`),
  );
  const c = new ClientStub("tester");
  c.connect(await connection.open(`a2ui:${run}`));
  const surface = async (suffix: string) => {
    expect(await until(() => c.surfaceIds().some((id) => id.endsWith(`/${suffix}`)))).toBe(true);
    return c.surfaceIds().find((id) => id.endsWith(`/${suffix}`)) as string;
  };
  const answer = async (suffix: string, value: unknown) => {
    const outcome = await c.write(await surface(suffix), "/answer", { action: "accept", value });
    expect(JSON.stringify(outcome)).toContain('"accepted":true');
  };
  return { connection, surface, answer };
}

const log: string[] = [];
const _push = log.push.bind(log);
log.push = (...a: string[]) => { console.error("M:", ...a); return _push(...a); };
afterAll(() => console.log(`\n#107 measurements:\n${log.join("\n")}`));

describe.each([["a1 replay", ""], ["baseline", "b-"]])("#107 %s: a run waiting on people hibernates", (mode, P) => {
  it("Expense waiting on details evicts, and completes when answered after the eviction", async () => {
    await workerd.call(`/runs/${P}e1/start`, { process: "Expense" });
    const c = await client(`${P}e1`);
    await c.surface("details");
    const before = (await workerd.call<{ created: number }>(`/runs/${P}e1/info`)).created;
    const first = await evict(`${P}e1`);
    const after = (await workerd.call<{ created: number }>(`/runs/${P}e1/info`)).created;
    log.push(`[${mode}] expense object recreated after evict: ${after !== before}`);
    log.push(`[${mode}] expense/details: ${first}`);
    expect(first).toMatch(/^ok|not currently running/);
    await c.answer("details", { title: "Taxi", amount: 12 });
    await c.surface("ok");
    const second = await evict(`${P}e1`);
    log.push(`[${mode}] expense/ok: ${second}`);
    expect(second).toMatch(/^ok|not currently running/);
    await c.answer("ok", { decision: "approve" });
    expect(await until(async () => (await statusOf(`${P}e1`)) === "completed")).toBe(true);
    await c.connection.close();
  });

  it("a timer-only stage (4 s) evicts mid-wait", async () => {
    await workerd.call(`/runs/${P}n1/start`, { process: "Nap4" });
    await new Promise((r) => setTimeout(r, 300));
    const before = (await workerd.call<{ created: number }>(`/runs/${P}n1/info`)).created;
    const r = await evict(`${P}n1`);
    const st = await statusOf(`${P}n1`);
    const after = (await workerd.call<{ created: number }>(`/runs/${P}n1/info`)).created;
    log.push(`[${mode}] nap4: ${r}; status right after evict: ${st}; recreated: ${after !== before}`);
    expect(r).toMatch(/^ok \(\d{1,3} ms\)/);
    expect(await until(async () => (await statusOf(`${P}n1`)) === "completed", 10_000)).toBe(true);
  });

  it("variables set before the ask survive; counts the trigger's runs", async () => {
    await workerd.call(`/runs/${P}v1/start`, { process: "Count" });
    const c = await client(`${P}v1`);
    await c.surface("q");
    const r = await evict(`${P}v1`);
    log.push(`[${mode}] count/q: ${r}`);
    expect(r).toMatch(/^ok/);
    await c.answer("q", { x: 7 });
    expect(await until(async () => (await statusOf(`${P}v1`)) === "completed")).toBe(true);
    const vars = await variablesOf(`${P}v1`);
    log.push(`[${mode}] count vars after: ${JSON.stringify(vars)}`);
    expect(vars?.got).toBe(7);
    await c.connection.close();
  });

  it("same, answered without an eviction (in-memory suspension)", async () => {
    await workerd.call(`/runs/${P}v2/start`, { process: "Count" });
    const c = await client(`${P}v2`);
    await c.surface("q");
    await new Promise((r) => setTimeout(r, 300));
    await c.answer("q", { x: 8 });
    expect(await until(async () => (await statusOf(`${P}v2`)) === "completed")).toBe(true);
    const vars = await variablesOf(`${P}v2`);
    log.push(`[${mode}] count (no evict) vars after: ${JSON.stringify(vars)}`);
    expect(vars?.got).toBe(8);
    await c.connection.close();
  });

  it("a parent awaiting the end of a child that asks", async () => {
    await workerd.call(`/runs/${P}p1/start`, { process: "Boss" });
    const c = await client(`${P}p1`);
    await c.surface("kq");
    const r = await evict(`${P}p1`);
    log.push(`[${mode}] boss/kid kq: ${r}`);
    expect(r).toMatch(/^ok/);
    await c.answer("kq", { x: 1 });
    expect(await until(async () => (await statusOf(`${P}p1`)) === "completed")).toBe(true);
    log.push(`[${mode}] boss vars after: ${JSON.stringify(await variablesOf(`${P}p1`))}`);
    await c.connection.close();
  });

  it("a handler awaiting an ask", async () => {
    await workerd.call(`/runs/${P}k1/start`, { process: "Hand" });
    const c = await client(`${P}k1`);
    await c.surface("hq");
    const r = await evict(`${P}k1`);
    log.push(`[${mode}] handler hq: ${r}`);
    expect(r).toMatch(/^ok/);
    await c.answer("hq", { x: 3 });
    expect(await until(async () => (await statusOf(`${P}k1`)) === "completed")).toBe(true);
    log.push(`[${mode}] hand vars after: ${JSON.stringify(await variablesOf(`${P}k1`))}`);
    await c.connection.close();
  });

  it("a generator trigger awaiting asks", async () => {
    await workerd.call(`/runs/${P}g1/start`, { process: "Gen" });
    const c = await client(`${P}g1`);
    await c.surface("ga");
    const r = await evict(`${P}g1`);
    log.push(`[${mode}] gen ga: ${r}`);
    expect(r).toMatch(/^ok/);
    await c.answer("ga", { x: 1 });
    await c.surface("gb");
    const r2 = await evict(`${P}g1`);
    log.push(`[${mode}] gen gb: ${r2}`);
    expect(r2).toMatch(/^ok/);
    await c.answer("gb", { x: 2 });
    expect(await until(async () => (await statusOf(`${P}g1`)) === "completed")).toBe(true);
    log.push(`[${mode}] gen vars after: ${JSON.stringify(await variablesOf(`${P}g1`))}`);
    await c.connection.close();
  });
});

describe("#107 cross-check: a real restart on persisted storage", () => {
  it("a run waiting on an ask resumes in a new workerd and completes", async () => {
    const { mkdtempSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const dir = mkdtempSync(join(tmpdir(), "fsm107-"));
    const first = await startWorkerd({ durableObjectsPersist: dir });
    const built = await buildLibrary(library(), { bundler: nodeBundler() });
    await first.call("/directory/publish", { bundles: built.bundles });
    await first.call("/runs/r1/start", { process: "Count" });
    await new Promise((r) => setTimeout(r, 300));
    let t = Date.now();
    await first.dispose();
    const disposed = Date.now() - t;
    t = Date.now();
    const second = await startWorkerd({ durableObjectsPersist: dir });
    const restarted = Date.now() - t;
    const saved = workerd;
    workerd = second;
    try {
      const c = await client("r1");
      await c.answer("q", { x: 5 });
      expect(await until(async () => (await statusOf("r1")) === "completed")).toBe(true);
      const vars = await variablesOf("r1");
      log.push(`restart: dispose ${disposed} ms, start ${restarted} ms, vars ${JSON.stringify(vars)}`);
      expect(vars?.got).toBe(5);
      await c.connection.close();
    } finally {
      workerd = saved;
      await second.dispose();
    }
  });
});
