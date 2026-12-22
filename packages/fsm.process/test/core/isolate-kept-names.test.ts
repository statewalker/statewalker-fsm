// The isolate's worker module gets functions from the engine's own source (`fn.toString()`), and so
// does the trigger helpers module process code imports. A build of the engine that keeps function
// names (esbuild's `keepNames`: wrangler's default, and CellB's) wraps named arrows and function
// expressions in calls of its `__name` helper, and a minified one renames that helper: functions
// shipped as source then call a helper the module they land in does not have (statewalker-fsm#329,
// #368). So those functions use no construct a build wraps, and this test builds the engine the
// ways hosts do and runs every path through the built source. A build lowered below ES2018 adds
// helpers for object spread, and is refused (shipped-source-floor.test.ts, #423).
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { type BuildOptions, build } from "esbuild";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

type Built = {
  shimSource: (prelude: string) => string;
  triggersModuleSource: () => string;
};

const BUILDS: Record<string, BuildOptions> = {
  "kept names (wrangler's default, CellB's)": { keepNames: true },
  "kept names and minified (wrangler deploy --minify)": { keepNames: true, minify: true },
  minified: { minify: true },
  // Syntax lowered below the runtime's (?? and ?. rewritten); object spread needs ES2018.
  "kept names, minified, lowered to ES2019": { keepNames: true, minify: true, target: "es2019" },
};

let dir: string;
const built: Record<string, Built> = {};

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "fsm-kept-names-"));
  const entry = join(dir, "entry.ts");
  const src = new URL("../../src/", import.meta.url).pathname;
  await writeFile(
    entry,
    [
      `export { shimSource } from ${JSON.stringify(join(src, "core/isolate.ts"))};`,
      `export { triggersModuleSource } from ${JSON.stringify(join(src, "definitions/trigger-api.ts"))};`,
      ``,
    ].join("\n"),
  );
  await Promise.all(
    Object.entries(BUILDS).map(async ([name, options], i) => {
      const outfile = join(dir, `engine-${i}.mjs`);
      await build({
        entryPoints: [entry],
        outfile,
        bundle: true,
        format: "esm",
        platform: "neutral",
        logLevel: "error",
        ...options,
      });
      built[name] = await import(pathToFileURL(outfile).href);
    }),
  );
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

const importSource = (source: string) =>
  import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);

/** The shim's entrypoint over a bundle module whose parts are given as source. */
async function entrypoint(engine: Built, mod: string) {
  const prelude = ["class WorkerEntrypoint {}", `const mod = ${mod};`].join("\n");
  const { default: Entrypoint } = await importSource(engine.shimSource(prelude));
  return new Entrypoint();
}

describe.each(Object.keys(BUILDS))("an engine built with %s", (name) => {
  it("ships no call of a build's name helper", () => {
    // Without minify the helper keeps its name: any wrapped construct shows as a call of it.
    const engine = built[name];
    expect(engine.shimSource("")).not.toMatch(/__name\b/);
    expect(engine.triggersModuleSource()).not.toMatch(/__name\b/);
  });

  it("runs a scripted stand-in, its guarded inputs included", async () => {
    const shim = await entrypoint(
      built[name],
      "{ scripted: { Draft: (call) => ({ outputs: { seen: call.inputs.text, typo: call.inputs.txt } }) } }",
    );
    const events: unknown[] = [];
    const host = {
      call: async (call: string, event: unknown) => {
        if (call === "event") events.push(event);
        return { value: undefined };
      },
    };
    await shim.standIn("Draft", { inputs: { text: "hello" }, tools: [] }, host);
    expect(events).toEqual([
      expect.objectContaining({ type: "text", text: expect.stringContaining('input "txt"') }),
      { type: "result", outputs: { seen: "hello", typo: undefined } },
    ]);
  });

  it("evaluates declared triggers, observed and subscribed", async () => {
    const shim = await entrypoint(
      built[name],
      `{ triggers: {
        Review: { watch: ["var:done"], observe: (d) => d.get("var:done") ? { event: "reviewed", facts: { reason: "ok" } } : undefined },
        Inbox: { watch: ["file:/inbox/*"], init: (d) => d.list("file:/inbox").map((e) => e.name), on: (d, seen) => ({ event: d.list("file:/inbox").length > seen.length ? "received" : undefined, seen }) },
      } }`,
    );
    const input = { now: 10, state: {}, values: { "var:done": true }, lists: {} };
    expect(shim.evaluate("Review", input)).toEqual({
      proposal: { event: "reviewed", facts: { reason: "ok" } },
      wakes: [],
    });
    const lists = { "file:/inbox/*": [{ name: "a" }] };
    expect(shim.evaluate("Inbox", { now: 10, state: {}, values: {}, lists, init: true })).toEqual(
      expect.objectContaining({ seen: ["a"] }),
    );
    const more = { "file:/inbox/*": [{ name: "a" }, { name: "b" }] };
    expect(
      shim.evaluate("Inbox", { now: 10, state: {}, values: {}, lists: more, seen: ["a"] }),
    ).toEqual(expect.objectContaining({ proposal: { event: "received" } }));
  });

  it("answers a handler's form, action, job and spawn locally", async () => {
    const shim = await entrypoint(
      built[name],
      `{ handlers: { main: { Draft: (ctx) => {
        const form = ctx.form("details");
        const action = ctx.action("approve", { label: "Approve" });
        const job = ctx.job("fetch", { kind: "http", input: { url: "https://example.org" } });
        const child = ctx.spawn("child", { process: "Check", parameters: {} });
        ctx.variables.seen = { form: form.id, action: typeof action, job: job.status, child: child.status };
      } } } }`,
    );
    const host = { call: async () => ({ value: undefined }) };
    const asks = { details: { kind: "form", message: "Details?", schema: { type: "object" } } };
    const data = { forms: {}, actions: {}, asks, deadlines: {}, jobs: {} };
    const d = { state: { key: "Draft" }, visit: 1, variables: {}, data, now: 0 };
    const result = await shim.run("handler", "main", "Draft", d, host);
    expect(result.vars.set.seen).toEqual({
      form: "details",
      action: "object",
      job: "pending",
      child: "pending",
    });
  });

  it("runs a handler's ctx.step, the step runtime in the worker (statewalker-fsm#474)", async () => {
    const shim = await entrypoint(
      built[name],
      `{ handlers: { main: { Pay: async (ctx) => {
        ctx.variables.paid = await ctx.step.do("pay", async (c) => ({ attempt: c.attempt }));
      } } } }`,
    );
    // The engine's step calls, in memory: what was saved, each answered with the time.
    const saved: Record<string, unknown> = {};
    const ops: Record<string, (...args: never[]) => unknown> = {
      records: () => ({}),
      save: (records: Record<string, unknown>) => void Object.assign(saved, records),
      // The attempt's timeout: not reached.
      wait: () => new Promise(() => {}),
    };
    const host = {
      call: async (_diff: unknown, call: string, op: string, ...args: never[]) => {
        if (call !== "step") return { value: undefined };
        return { value: { value: await ops[op]?.(...args), now: 5, aborted: false } };
      },
    };
    const d = { state: { key: "Pay" }, visit: 1, variables: {}, now: 5 };
    const result = await shim.run("handler", "main", "Pay", d, host);
    expect(result.vars.set.paid).toEqual({ attempt: 1 });
    expect(saved["s:do:1:pay"]).toMatchObject({ done: true, value: { attempt: 1 } });
  });

  it("gives process code trigger helpers that run", async () => {
    const helpers = await importSource(built[name].triggersModuleSource());
    const folder = helpers.watchFolder("inbox", { added: "received" });
    expect(folder.init({ list: () => [{ name: "b" }, { name: "a" }] })).toEqual(["a", "b"]);
    expect(helpers.observe({ watch: ["clock"] }, () => "tick").watch).toEqual(["clock"]);
  });
});
