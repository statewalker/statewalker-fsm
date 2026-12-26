// Model tiers and effort: a chart asks for a kind of model (`agent.tier`) and an effort
// (`agent.effort`); the host maps tiers to models over the adapter's own, a pinned `agent.model`
// wins, `edge` falls back to the small tier, and the agent call's record keeps what was asked and
// what ran.
import { describe, expect, it } from "vitest";
import {
  type AgentAdapter,
  type AgentCall,
  createAgents,
  parseTierOverrides,
  resolveAgentModel,
  scriptedAdapter,
} from "../../src/agents/index.ts";
import { agentModelChoiceOf, type ProcessState } from "../../src/core/index.ts";
import { createHistory, type HistoryEntry } from "../../src/history/index.ts";
import { engineFor, library, user } from "../helpers.ts";

const at = (...agents: (Record<string, unknown> | undefined)[]): ProcessState[] =>
  agents.map((agent, i) => ({ key: `S${i}`, ...(agent ? { agent } : {}) }));

describe("the model a state asks for", () => {
  it("is set by the nearest block that sets a model or a tier", () => {
    expect(agentModelChoiceOf(at({ tier: "small" }, undefined, {}))).toEqual({ tier: "small" });
    expect(agentModelChoiceOf(at({ model: "m" }, { tier: "big" }))).toEqual({ tier: "big" });
    expect(agentModelChoiceOf(at({ tier: "big" }, { model: "m" }))).toEqual({ model: "m" });
    expect(agentModelChoiceOf(at({ model: "m", tier: "big" }))).toEqual({
      model: "m",
      tier: "big",
      both: true,
    });
    expect(agentModelChoiceOf(at({ effort: "low" }))).toEqual({});
  });
});

describe("resolveAgentModel", () => {
  const claude = { small: "haiku", normal: "sonnet", big: "opus" };
  const base = { adapterName: "claude", adapterTiers: claude, adapterEffort: true };

  it("maps a tier to the adapter's model", () => {
    expect(resolveAgentModel({ tier: "big" }, "high", base)).toEqual({
      model: "opus",
      tier: "big",
      effort: "high",
      notes: [],
    });
  });

  it("lets a pinned model win, through the aliases", () => {
    expect(
      resolveAgentModel({ model: "fast" }, undefined, { ...base, aliases: { fast: "m-1" } }),
    ).toEqual({ model: "m-1", notes: [] });
    expect(resolveAgentModel({ model: "m-2", tier: "big", both: true }, undefined, base)).toEqual({
      model: "m-2",
      notes: ["the model m-2 wins over the tier big"],
    });
  });

  it("takes the host's tiers over the adapter's, and resolves aliases they name", () => {
    expect(
      resolveAgentModel({ tier: "small" }, undefined, {
        ...base,
        tiers: { small: "cheap" },
        aliases: { cheap: "m-cheap" },
      }),
    ).toEqual({ model: "m-cheap", tier: "small", notes: [] });
  });

  it("falls back from edge to the small tier, with a note, unless edge has a model", () => {
    expect(resolveAgentModel({ tier: "edge" }, undefined, base)).toEqual({
      model: "haiku",
      tier: "edge",
      notes: ["no edge model: the small tier's model is used"],
    });
    expect(
      resolveAgentModel({ tier: "edge" }, undefined, { ...base, tiers: { edge: "local" } }),
    ).toEqual({ model: "local", tier: "edge", notes: [] });
  });

  it("leaves an unmapped tier to the adapter's default model, with a note", () => {
    expect(resolveAgentModel({ tier: "normal" }, undefined, { adapterName: "codex" })).toEqual({
      tier: "normal",
      notes: ["no model for the tier normal: the adapter's default model is used"],
    });
  });

  it("notes an effort the adapter ignores, and unknown values", () => {
    expect(resolveAgentModel({}, "low", { adapterName: "scripted" })).toEqual({
      effort: "low",
      notes: ['the adapter "scripted" does not support effort: low is ignored'],
    });
    expect(resolveAgentModel({ tier: "huge" }, "max", base).notes).toEqual([
      'unknown tier "huge": the adapter\'s default model is used',
      'unknown effort "max": ignored',
    ]);
  });
});

describe("parseTierOverrides (--tier)", () => {
  it("reads tier=model items", () => {
    expect(parseTierOverrides(["small=a", "edge=local/model=x"])).toEqual({
      small: "a",
      edge: "local/model=x",
    });
  });
  it("refuses an unknown tier or a missing model", () => {
    expect(() => parseTierOverrides(["tiny=a"])).toThrow(/"tiny" is not a tier/);
    expect(() => parseTierOverrides(["small="])).toThrow(/give the model/);
    expect(() => parseTierOverrides(["small"])).toThrow(/give the model/);
  });
});

describe("an agent call with a tier and an effort", () => {
  /** A process whose root defaults to the small tier at low effort, and whose Draft asks big. */
  const files = (draftAgent: Record<string, unknown>) => {
    const lib = library(
      [
        {
          key: "Draft",
          agent: draftAgent,
          outputs: { variables: [{ name: "title" }] },
          events: { drafted: "Done." },
        },
      ],
      [
        ["", "*", "Draft"],
        ["Draft", "drafted", ""],
      ],
      {
        "prompts/Draft.md": "Write a title.\n",
        "triggers/t.ts": `export const Draft = { watch: ["var:title"], observe: (d: any) => (d.get("var:title") ? "drafted" : undefined) };\n`,
      },
    );
    const chart = JSON.parse(lib["P/process.fsm.json"]);
    chart.agent = { tier: "small", effort: "low" };
    lib["P/process.fsm.json"] = JSON.stringify(chart);
    return lib;
  };

  const runWith = async (
    draftAgent: Record<string, unknown>,
    adapterExtra: Partial<AgentAdapter>,
  ) => {
    const calls: AgentCall[] = [];
    const scripted = scriptedAdapter({ standIns: { Draft: () => ({ outputs: { title: "T" } }) } });
    const adapter: AgentAdapter = {
      ...adapterExtra,
      run(call, options) {
        calls.push(call);
        return scripted.run(call, options);
      },
    };
    let history: ReturnType<typeof createHistory> | undefined;
    const env = await engineFor(files(draftAgent), {
      agents: createAgents({ adapters: { a: adapter }, tiers: { normal: "host-normal" } }),
      extensions: (store) => {
        history = createHistory(store);
        return [history.extension];
      },
    });
    const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    expect(await run.finished).toMatchObject({ status: "completed" });
    const entries: HistoryEntry[] = [];
    for await (const e of (history as ReturnType<typeof createHistory>).entries("r1", "root"))
      entries.push(e);
    return { call: calls[0], record: entries.find((e) => e.type === "agent") };
  };

  it("hands the adapter the tier's model and the effort, and records both", async () => {
    const { call, record } = await runWith(
      { effort: "high" },
      { tiers: { small: "a-small", big: "a-big" }, effort: true },
    );
    expect(call.agent).toMatchObject({ model: "a-small", tier: "small", effort: "high" });
    expect(record).toMatchObject({ adapter: "a", model: "a-small", tier: "small", effort: "high" });
    expect(record).not.toHaveProperty("notes");
  });

  it("lets a leaf's model win over the process's tier", async () => {
    const { call, record } = await runWith({ model: "pinned" }, { tiers: { small: "a-small" } });
    expect(call.agent.model).toBe("pinned");
    expect(call.agent).not.toHaveProperty("tier");
    expect(record).toMatchObject({ model: "pinned", effort: "low" });
    expect(record).not.toHaveProperty("tier");
    expect((record as { notes?: string[] }).notes).toEqual([
      'the adapter "a" does not support effort: low is ignored',
    ]);
  });

  it("takes the host's tier model, and records the edge fallback", async () => {
    const normal = await runWith(
      { tier: "normal" },
      { tiers: { normal: "a-normal" }, effort: true },
    );
    expect(normal.record).toMatchObject({ model: "host-normal", tier: "normal" });
    const edge = await runWith({ tier: "edge" }, { tiers: { small: "a-small" }, effort: true });
    expect(edge.record).toMatchObject({
      model: "a-small",
      tier: "edge",
      notes: ["no edge model: the small tier's model is used"],
    });
  });
});
