// Scripted stand-ins through an isolating loader (statewalker/statewalker-root#768): a bundle's
// `scripted/` stand-in runs inside the loaded worker, reaching the call's tools and files through
// the engine, so agent states play their stand-ins on every runtime (workerd's Worker Loader, the
// worker-thread and Web Worker loaders).
import { describe, expect, it } from "vitest";
import { type AgentCall, type AgentEvent, scriptedAdapter } from "../../src/agents/index.ts";
import { oneLeafProcess } from "../../src/conformance/util.ts";
import { isolatedLoader } from "../../src/core/index.ts";
import { buildLibrary } from "../../src/definitions/index.ts";
import { nodeBundler, workerThreadRuntime } from "../../src/node/index.ts";

const STAND_IN = `
export async function Work(call: any) {
  const echo = call.tools.find((t: any) => t.name === "echo");
  const said = await echo.run({ text: call.prompt }, { signal: undefined });
  await call.files.write("/note.txt", [new TextEncoder().encode("noted")]);
  const back = await call.files.exists("/note.txt");
  return { outputs: { said, back }, summary: "done by " + call.source.state };
}
`;

const STREAMING = `
export async function* Work(call: any) {
  yield { type: "text", text: "thinking about " + call.prompt };
  yield { type: "result", outputs: { n: 1 } };
}
`;

const RESUMING = `
export async function* Work(call: any) {
  const echo = call.tools.find((t: any) => t.name === "echo");
  yield { type: "text", text: "before" };
  const first = await echo.run({ text: "one" }, { signal: undefined });
  yield { type: "text", text: "between" };
  const second = await echo.run({ text: "two" }, { signal: undefined });
  yield { type: "text", text: "after" };
  yield { type: "result", outputs: { first, second } };
}
`;

const SYNC = `
export function* Work() {
  yield { type: "text", text: "sync" };
  yield { type: "result", outputs: { n: 2 } };
}
`;

const WAITING = `
export async function Work(call: any, { signal }: any) {
  const echo = call.tools.find((t: any) => t.name === "echo");
  try {
    await echo.run({ text: "hold" }, { signal });
  } catch {}
  return { outputs: { aborted: signal.aborted } };
}
`;

async function loadStandIn(source: string) {
  const files = oneLeafProcess("P");
  files["P/scripted/work.ts"] = source;
  const built = await buildLibrary(files, { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  const bundle = built.bundles[0];
  const loader = isolatedLoader(workerThreadRuntime, { source: async () => bundle });
  const { module } = await loader.load(bundle.manifest.hash);
  return {
    loader,
    standIn: module.scripted.Work as (c: AgentCall, o: { signal: AbortSignal }) => unknown,
  };
}

function callOf(written: string[]): AgentCall {
  return {
    prompt: "hello",
    outputs: { type: "object", properties: {} },
    files: {
      async *read() {},
      async write(path) {
        written.push(path);
      },
      async *list() {},
      exists: async (path) => written.includes(path),
      remove: async () => false,
    },
    tools: [
      {
        name: "echo",
        description: "Echoes its input.",
        inputSchema: { type: "object", properties: {} },
        run: async (input) => ({ echoed: input.text }),
      },
    ],
    ownTools: [],
    inputs: {},
    agent: {},
    source: {
      run: "r1",
      instance: "root",
      process: "P",
      state: "Work",
      hash: "h",
      visit: 1,
    } as never,
  };
}

async function eventsOf(out: unknown): Promise<AgentEvent[]> {
  const events: AgentEvent[] = [];
  for await (const event of out as AsyncIterable<AgentEvent>) events.push(event);
  return events;
}

describe("a scripted stand-in through an isolating loader", () => {
  it("runs in the worker, calling the call's tools and files in the engine", async () => {
    const { loader, standIn } = await loadStandIn(STAND_IN);
    expect(typeof standIn).toBe("function");
    const written: string[] = [];
    const events = await eventsOf(
      standIn(callOf(written), { signal: new AbortController().signal }),
    );
    expect(events.at(-1)).toEqual({
      type: "result",
      outputs: { said: { echoed: "hello" }, back: true },
      summary: "done by Work",
    });
    expect(written).toEqual(["/note.txt"]);
    await loader.close();
  });

  it("warns, in the worker too, when the stand-in reads an input Work does not declare (#312)", async () => {
    const files = oneLeafProcess("P");
    files["P/scripted/work.ts"] =
      "export function Work(call: any) {\n  return { outputs: { t: `${call.inputs.topic}/${call.inputs.topik}` } };\n}\n";
    const built = await buildLibrary(files, { bundler: nodeBundler() });
    const bundle = built.bundles[0];
    const loader = isolatedLoader(workerThreadRuntime, { source: async () => bundle });
    const adapter = scriptedAdapter({ loader });
    const base = callOf([]);
    const source = { ...base.source, hash: bundle.manifest.hash };
    const call = { ...base, source, inputs: { topic: "caches" } };
    const events = await eventsOf(adapter.run(call, { signal: new AbortController().signal }));
    expect(events).toEqual([
      {
        type: "text",
        text: 'warning: the stand-in of Work read the input "topik", which Work does not declare (declared: topic)',
      },
      { type: "result", outputs: { t: "caches/undefined" } },
    ]);
    await loader.close();
  });

  it("passes on the warning of a stand-in that then throws, from the worker (#312)", async () => {
    const files = oneLeafProcess("P");
    files["P/scripted/work.ts"] =
      "export function Work(call: any) {\n  return { outputs: { t: call.inputs.topik.trim() } };\n}\n";
    const built = await buildLibrary(files, { bundler: nodeBundler() });
    const bundle = built.bundles[0];
    const loader = isolatedLoader(workerThreadRuntime, { source: async () => bundle });
    const adapter = scriptedAdapter({ loader });
    const base = callOf([]);
    const call = {
      ...base,
      source: { ...base.source, hash: bundle.manifest.hash },
      inputs: { topic: "c" },
    };
    const events: AgentEvent[] = [];
    await expect(
      (async () => {
        for await (const e of adapter.run(call, { signal: new AbortController().signal }))
          events.push(e);
      })(),
    ).rejects.toThrow(/trim/);
    expect(events).toEqual([
      {
        type: "text",
        text: 'warning: the stand-in of Work read the input "topik", which Work does not declare (declared: topic)',
      },
    ]);
    await loader.close();
  });

  it("passes on the events of a stand-in that streams them", async () => {
    const { loader, standIn } = await loadStandIn(STREAMING);
    const events = await eventsOf(standIn(callOf([]), { signal: new AbortController().signal }));
    expect(events).toEqual([
      { type: "text", text: "thinking about hello" },
      { type: "result", outputs: { n: 1 } },
    ]);
    await loader.close();
  });

  it("passes on the events of a stand-in that yields them synchronously", async () => {
    const { loader, standIn } = await loadStandIn(SYNC);
    const events = await eventsOf(standIn(callOf([]), { signal: new AbortController().signal }));
    expect(events).toEqual([
      { type: "text", text: "sync" },
      { type: "result", outputs: { n: 2 } },
    ]);
    await loader.close();
  });

  it("does not stream an earlier turn's events again on a resumed turn (the scripted adapter)", async () => {
    const files = oneLeafProcess("P");
    files["P/scripted/work.ts"] = RESUMING;
    const built = await buildLibrary(files, { bundler: nodeBundler() });
    const bundle = built.bundles[0];
    const loader = isolatedLoader(workerThreadRuntime, { source: async () => bundle });
    const adapter = scriptedAdapter({ loader });
    const call = callOf([]);
    // The first turn called `echo` once; this turn replays it from the transcript.
    call.transcript = [
      { type: "text", text: "before" },
      { type: "call", tool: "echo", input: { text: "one" }, output: { echoed: "one" } },
    ];
    call.source = { ...call.source, hash: bundle.manifest.hash };
    const events: AgentEvent[] = [];
    for await (const event of adapter.run(call, { signal: new AbortController().signal })) {
      events.push(event);
    }
    expect(
      events.filter((e) => e.type === "text").map((e) => (e as { text: string }).text),
    ).toEqual(["between", "after"]);
    expect(events.at(-1)).toMatchObject({
      type: "result",
      outputs: { first: { echoed: "one" }, second: { echoed: "two" } },
    });
    await loader.close();
  });

  it("aborts the stand-in's signal when the engine's aborts", async () => {
    const { loader, standIn } = await loadStandIn(WAITING);
    const abort = new AbortController();
    const call = callOf([]);
    call.tools[0].run = (_input, { signal }) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener("abort", () => reject(new Error("aborted"))),
      );
    const out = eventsOf(standIn(call, { signal: abort.signal }));
    await new Promise((r) => setTimeout(r, 100));
    abort.abort();
    const events = await out;
    expect(events.at(-1)).toEqual({ type: "result", outputs: { aborted: true } });
    await loader.close();
  });
});
