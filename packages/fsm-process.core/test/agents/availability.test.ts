// A run is refused at start when one of its agent states would use an adapter that is not
// registered, or that cannot run on this runtime (the CLI adapter where processes cannot be
// spawned): misconfiguration fails at start, not at the state.
import { describe, expect, it } from "vitest";
import { type AgentAdapter, createAgents, scriptedAdapter } from "../../src/agents/index.ts";
import { EngineConfigError } from "../../src/core/index.ts";
import { engineFor, library, user } from "../helpers.ts";

/** Draft is an agent state; Plain is not. `agent` is Draft's agent options. */
function lib(agent?: Record<string, unknown>) {
  return library(
    [
      {
        key: "Plain",
        events: { next: "Go on." },
      },
      {
        key: "Draft",
        outputs: { variables: [{ name: "title" }] },
        events: { drafted: "Drafted." },
        ...(agent ? { agent } : {}),
      },
    ],
    [
      ["", "*", "Plain"],
      ["Plain", "next", "Draft"],
      ["Draft", "drafted", ""],
    ],
    {
      "prompts/Draft.md": "Draft it.\n",
      "triggers/plain.ts": `export const Plain = { watch: [], observe: () => "next" };\n`,
      "triggers/draft.ts": `export const Draft = { watch: [], observe: () => "drafted" };\n`,
    },
  );
}

const noSpawn: AgentAdapter = {
  run: () => {
    throw new Error("never called");
  },
  unavailable: () => "this runtime cannot spawn processes",
};
const scripted = scriptedAdapter({ standIns: { Draft: () => ({ outputs: { title: "T" } }) } });

describe("createAgents: refusing a run at start", () => {
  it("refuses a run whose agent state would use an adapter that cannot run here", async () => {
    const agents = createAgents({ adapters: { cli: noSpawn, scripted }, default: "cli" });
    const { engine, hash } = await engineFor(lib(), { agents });
    const start = engine.start({ process: hash, actor: user });
    await expect(start).rejects.toThrow(EngineConfigError);
    await expect(engine.start({ process: hash, actor: user })).rejects.toThrow(
      'P/Draft needs the agent adapter "cli": this runtime cannot spawn processes',
    );
  });

  it("refuses a run that binds an adapter the host has not registered", async () => {
    const agents = createAgents({ adapters: { scripted } });
    const { engine, hash } = await engineFor(lib(), { agents });
    await expect(
      engine.start({ process: hash, actor: user, agents: { default: "codex" } }),
    ).rejects.toThrow('P/Draft needs the agent adapter "codex", which is not registered');
  });

  it("follows the chart's agent.adapter", async () => {
    const agents = createAgents({ adapters: { cli: noSpawn, scripted }, default: "scripted" });
    const { engine, hash } = await engineFor(lib({ adapter: "cli" }), { agents });
    await expect(engine.start({ process: hash, actor: user })).rejects.toThrow(
      'P/Draft needs the agent adapter "cli"',
    );
  });

  it("starts a run whose binding keeps its agent states off that adapter", async () => {
    const agents = createAgents({ adapters: { cli: noSpawn, scripted }, default: "cli" });
    const { engine, hash } = await engineFor(lib(), { agents });
    const run = await engine.start({
      process: hash,
      actor: user,
      agents: { states: { "P/Draft": "scripted" } },
    });
    expect(await run.finished).toMatchObject({ status: "completed" });
  });

  it("starts a process without agent states whatever the adapters", async () => {
    const files = library(
      [{ key: "Plain", events: { next: "Go on." } }],
      [
        ["", "*", "Plain"],
        ["Plain", "next", ""],
      ],
      { "triggers/plain.ts": `export const Plain = { watch: [], observe: () => "next" };\n` },
    );
    const agents = createAgents({ adapters: { cli: noSpawn }, default: "cli" });
    const { engine, hash } = await engineFor(files, { agents });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toMatchObject({ status: "completed" });
  });
});
