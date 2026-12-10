// The engine's side of agent states: a state with a prompt is an agent state, and its work is done
// by the engine's agent-states hook (the agents module gives one). Here the hook is hand-made.
import { describe, expect, it } from "vitest";
import {
  type AgentStates,
  type AgentVisit,
  EngineConfigError,
  type EngineEvents,
} from "../../src/core/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

/** Draft is an agent state (it has a prompt); its trigger checks draft.md. */
function draftLibrary(extra: Record<string, string> = {}) {
  return library(
    [
      {
        key: "Draft",
        outputs: { files: [{ path: "draft.md" }] },
        events: { drafted: "The draft is written.", retry: "Try again." },
      },
    ],
    [
      ["", "*", "Draft"],
      ["Draft", "drafted", ""],
      ["Draft", "retry", "Draft"],
      ["Draft", "failed", ""],
    ],
    {
      "prompts/Draft.md": "Write draft.md.\n",
      "triggers/draft.ts": [
        `export const Draft = {`,
        `  watch: ["file:/draft.md"],`,
        `  observe: (d: any) => (d.get("file:/draft.md") !== undefined ? "drafted" : undefined),`,
        `};`,
        ``,
      ].join("\n"),
      ...extra,
    },
  );
}

const failures = (steps: EngineEvents["step"][]) =>
  steps.filter((s) => s.event === "failed").map((s) => s.facts);

describe("agent states", () => {
  it("fail at their start with a reason when the engine has no agent adapter", async () => {
    const files = draftLibrary({
      "handlers/actions/draft.ts": `export async function Draft(ctx: any) {\n  ctx.log("handler ran");\n}\n`,
    });
    const { engine, hash, steps } = await engineFor(files);
    const logs: string[] = [];
    engine.bus.on("log", (l) => {
      logs.push(l.message);
    });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(failures(steps)).toEqual([
      { check: "agent", message: "Draft is an agent state, and the engine has no agent adapter" },
    ]);
    expect(logs).not.toContain("handler ran");
  });

  it("run their agent after the state's handlers and before its trigger", async () => {
    const order: string[] = [];
    const files = draftLibrary({
      "handlers/actions/draft.ts": `export async function Draft(ctx: any) {\n  ctx.log("handler");\n}\n`,
    });
    const agents: AgentStates = {
      async run(visit: AgentVisit) {
        order.push(
          `agent ${visit.ctx.state.key} ${visit.ctx.visit} ${visit.process.bundle.prompts.Draft.trim()}`,
        );
        await visit.ctx.files.write("draft.md", "# Draft\n");
      },
    };
    const { engine, hash } = await engineFor(files, { agents });
    engine.bus.on("log", (l) => {
      order.push(l.message);
    });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "drafted" });
    expect(order).toEqual(["handler", "agent Draft 1 Write draft.md."]);
  });

  it("fail the step check `agent` when the hook reports a failure; the trigger does not run", async () => {
    const files = draftLibrary({
      // The trigger marks its evaluation, so the test sees whether it ran.
      "triggers/draft.ts": `export const Draft = { watch: [], observe: () => {\n  (globalThis as any).__draftEvaluated = true;\n  return "drafted";\n} };\n`,
    });
    const agents: AgentStates = { run: async () => ({ failure: "the adapter failed: boom" }) };
    const { engine, hash, steps } = await engineFor(files, { agents });
    (globalThis as any).__draftEvaluated = false;
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(failures(steps)).toEqual([{ check: "agent", message: "the adapter failed: boom" }]);
    expect((globalThis as any).__draftEvaluated).toBe(false);
  });

  it("give a re-entered state the reason its previous visit was left with", async () => {
    const files = draftLibrary({
      "triggers/draft.ts": [
        `export const Draft = { watch: [], observe: (d: any) =>`,
        `  d.get("state:visit") === 1 ? { event: "retry", facts: { reason: "too short" } } : "drafted" };`,
        ``,
      ].join("\n"),
    });
    const reasons: Array<string | undefined> = [];
    const agents: AgentStates = {
      async run(visit) {
        reasons.push(visit.ctx.previousReason);
        await visit.ctx.files.write("draft.md", `# Draft ${visit.ctx.visit}\n`);
      },
    };
    const { engine, hash } = await engineFor(files, { agents });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "drafted" });
    expect(reasons).toEqual([undefined, "too short"]);
  });

  it("record each call; a resumed visit gets its recorded calls and is not called again", async () => {
    const files = draftLibrary({
      // The trigger never fires, so the run can stop after the call.
      "triggers/draft.ts": `export const Draft = { watch: [], observe: () => undefined };\n`,
    });
    const calls: EngineEvents["agent.call"][] = [];
    const seen: unknown[] = [];
    const agents: AgentStates = {
      async run(visit) {
        seen.push(visit.recorded ?? null);
        if (visit.recorded) return;
        await visit.ctx.files.write("draft.md", "# Draft\n");
        await visit.record({
          call: 1,
          adapter: "hand",
          prompt: "Write draft.md.",
          events: [{ type: "text", text: "done" }],
          outputs: {},
        });
      },
    };
    const first = await engineFor(files, { agents });
    first.engine.bus.on("agent.call", (c) => {
      calls.push(c);
    });
    const run = await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    await until(() => calls.length === 1);
    expect(calls[0]).toMatchObject({
      run: "r1",
      instance: "root",
      state: "Draft",
      visit: 1,
      record: { call: 1, adapter: "hand", prompt: "Write draft.md." },
    });
    const snapshot = run.snapshot();
    expect(snapshot[0].agentCalls).toEqual([{ state: "Draft", visit: 1, calls: 1 }]);

    const second = first.make();
    // The same hook object in a new engine: the resumed visit sees the recorded call.
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    await until(() => seen.length === 2);
    expect(seen).toEqual([null, { state: "Draft", visit: 1, calls: 1 }]);
    await resumed.control.force("drafted", { actor: user });
    expect(await resumed.finished).toEqual({ status: "completed", event: "drafted" });
  });

  it("refuse a run at start when the hook's check finds a problem, new or resumed", async () => {
    const checked: unknown[] = [];
    const hook: AgentStates = {
      run: async () => undefined,
      check(processes, binding) {
        checked.push({ processes: processes.map((p) => p.bundle.manifest.name), binding });
        return "Draft needs the CLI adapter, which cannot run here";
      },
    };
    const { engine, hash, steps } = await engineFor(draftLibrary(), { agents: hook });
    await expect(
      engine.start({ process: hash, actor: user, runId: "r1", agents: { default: "cli" } }),
    ).rejects.toThrow(EngineConfigError);
    await expect(engine.start({ process: hash, actor: user })).rejects.toThrow(
      "Draft needs the CLI adapter, which cannot run here",
    );
    expect(steps).toEqual([]);
    expect(engine.snapshot("r1")).toBeUndefined();
    expect(checked[0]).toEqual({ processes: ["P"], binding: { default: "cli" } });
  });
});
