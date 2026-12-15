// A call's declared inputs (#312): the engine hands the state's declared input variables to the
// adapter as `call.inputs`, and a scripted stand-in that reads a name its state does not declare
// gets a warning in the call's events, not a silent `undefined`.
import { describe, expect, it } from "vitest";
import {
  type AgentCall,
  type AgentEvent,
  createAgents,
  scriptedAdapter,
} from "../../src/agents/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

const drain = async (stream: AsyncIterable<AgentEvent>) => {
  const out: AgentEvent[] = [];
  for await (const event of stream) out.push(event);
  return out;
};

const callWith = (inputs: Record<string, unknown>): AgentCall => ({
  prompt: "Do it.",
  outputs: { type: "object", properties: {} },
  files: {} as AgentCall["files"],
  tools: [],
  ownTools: [],
  inputs,
  agent: {},
  source: {
    run: "r",
    instance: "root",
    process: "P",
    hash: "h",
    state: "Draft",
    visit: 1,
    call: 1,
  },
});

describe("a call's declared inputs", () => {
  it("are the state's declared input variables, and only those", async () => {
    const files = library(
      [
        {
          key: "Prepare",
          events: { ready: "Ready." },
          outputs: { variables: [{ name: "topic" }, { name: "secret" }] },
        },
        {
          key: "Draft",
          inputs: { variables: [{ name: "topic" }, { name: "tone", required: false }] },
          outputs: { variables: [{ name: "title" }] },
          events: { drafted: "Done." },
        },
      ],
      [
        ["", "*", "Prepare"],
        ["Prepare", "ready", "Draft"],
        ["Draft", "drafted", ""],
      ],
      {
        "prompts/Draft.md": "Write a title.\n",
        "handlers/main/prepare.ts": `export async function Prepare(ctx: any) {\n  ctx.variables.topic = "caches";\n  ctx.variables.secret = "s";\n}\n`,
        "triggers/t.ts": [
          `export const Prepare = { watch: ["var:topic"], observe: (d: any) => (d.get("var:topic") ? "ready" : undefined) };`,
          `export const Draft = { watch: ["var:title"], observe: (d: any) => (d.get("var:title") ? "drafted" : undefined) };`,
          ``,
        ].join("\n"),
      },
    );
    const seen: Record<string, unknown>[] = [];
    const agents = createAgents({
      adapters: {
        scripted: scriptedAdapter({
          standIns: {
            Draft(call) {
              seen.push({ ...call.inputs });
              return { outputs: { title: `On ${call.inputs.topic}` } };
            },
          },
        }),
      },
    });
    const env = await engineFor(files, { agents });
    await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    await until(() => seen.length === 1);
    expect(seen[0]).toEqual({ topic: "caches", tone: undefined });
    expect(Object.keys(seen[0]).sort()).toEqual(["tone", "topic"]);
  });

  it("warn when a stand-in reads an input its state does not declare", async () => {
    const adapter = scriptedAdapter({
      standIns: {
        Draft: (call) => ({ outputs: { title: `${call.inputs.topic}/${call.inputs.topik}` } }),
      },
    });
    const events = await drain(
      adapter.run(callWith({ topic: "caches" }), { signal: new AbortController().signal }),
    );
    expect(events).toEqual([
      {
        type: "text",
        text: 'warning: the stand-in of Draft read the input "topik", which Draft does not declare (declared: topic)',
      },
      { type: "result", outputs: { title: "caches/undefined" } },
    ]);
  });

  it("keep the warning when the stand-in then throws on the undefined value", async () => {
    const events: AgentEvent[] = [];
    const adapter = scriptedAdapter({
      standIns: {
        Draft: (call) => ({ outputs: { title: (call.inputs.topik as string).trim() } }),
      },
    });
    const stream = adapter.run(callWith({ topic: "c" }), { signal: new AbortController().signal });
    await expect(
      (async () => {
        for await (const event of stream) events.push(event);
      })(),
    ).rejects.toThrow(TypeError);
    expect(events).toEqual([
      {
        type: "text",
        text: 'warning: the stand-in of Draft read the input "topik", which Draft does not declare (declared: topic)',
      },
    ]);
  });

  it("do not warn for declared names, JSON or inspection", async () => {
    const adapter = scriptedAdapter({
      standIns: {
        Draft: (call) => ({
          outputs: { title: JSON.stringify(call.inputs), has: "topik" in call.inputs },
        }),
      },
    });
    const events = await drain(
      adapter.run(callWith({ topic: "caches" }), { signal: new AbortController().signal }),
    );
    expect(events).toEqual([
      { type: "result", outputs: { title: '{"topic":"caches"}', has: false } },
    ]);
  });
});
