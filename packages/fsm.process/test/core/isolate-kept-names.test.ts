// The isolate's worker module gets functions from the engine's own source (`fn.toString()`), and so
// does the trigger helpers module process code imports. A build of the engine that keeps function
// names (esbuild's `keepNames`: wrangler's default, and CellB's) wraps named arrows and function
// expressions in calls of its `__name` helper, and a minified one renames that helper: functions
// shipped as source then call a helper the module they land in does not have (statewalker-fsm#329,
// #368). So those functions use no construct a build wraps, and this test builds the engine the
// ways hosts do and runs every path through the built source. A build lowered below ES2018 adds
// helpers for object spread, and is not supported.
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

/** A build lowered below ES2018: object spread needs helpers the shipped source cannot have. */
const REFUSED: Record<string, BuildOptions> = {
  "lowered to ES2017": { target: "es2017" },
  "kept names, minified, lowered to ES2017": { keepNames: true, minify: true, target: "es2017" },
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
    Object.entries({ ...BUILDS, ...REFUSED }).map(async ([name, options], i) => {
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

  it("gives process code trigger helpers that run", async () => {
    const helpers = await importSource(built[name].triggersModuleSource());
    const folder = helpers.watchFolder("inbox", { added: "received" });
    expect(folder.init({ list: () => [{ name: "b" }, { name: "a" }] })).toEqual(["a", "b"]);
    expect(helpers.observe({ watch: ["clock"] }, () => "tick").watch).toEqual(["clock"]);
  });
});

describe.each(Object.keys(REFUSED))("an engine built %s", (name) => {
  it("refuses to ship source, naming the floor (#423)", () => {
    const floor = /built for a target below ES2018/;
    expect(() => built[name].shimSource("")).toThrow(floor);
    expect(() => built[name].triggersModuleSource()).toThrow(floor);
  });
});
