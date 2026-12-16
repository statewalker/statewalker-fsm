// The engine's side of agent states: a state with a prompt is an agent state, and its work is done
// by the engine's agent-states hook (the agents module gives one). Here the hook is hand-made.
import { describe, expect, it } from "vitest";
import {
  type AgentStates,
  type AgentVisit,
  dataFolder,
  EngineConfigError,
  type EngineEvents,
  jobStore,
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

  it("give a state entered for the first time the reason of the step that entered it (#342)", async () => {
    const files = library(
      [
        { key: "Find", events: { notFound: "No spec." } },
        {
          key: "Ask",
          outputs: { files: [{ path: "spec.md" }] },
          events: { asked: "The spec is there." },
        },
      ],
      [
        ["", "*", "Find"],
        ["Find", "notFound", "Ask"],
        ["Ask", "asked", ""],
      ],
      {
        "prompts/Ask.md": "Ask for the spec.\n",
        "triggers/t.ts": [
          `export const Find = { watch: [], observe: () => ({ event: "notFound", facts: { reason: "no spec under docs/" } }) };`,
          `export const Ask = { watch: ["file:/spec.md"], observe: (d: any) => (d.get("file:/spec.md") !== undefined ? "asked" : undefined) };`,
          ``,
        ].join("\n"),
      },
    );
    const seen: Array<{ entered?: string; previous?: string }> = [];
    const agents: AgentStates = {
      async run(visit) {
        seen.push({ entered: visit.ctx.enteredReason, previous: visit.ctx.previousReason });
        await visit.ctx.files.write("spec.md", "# Spec\n");
      },
    };
    const { engine, hash } = await engineFor(files, { agents });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "asked" });
    expect(seen).toEqual([{ entered: "no spec under docs/", previous: undefined }]);
  });

  it("give a revisit its previous reason, and no entered reason", async () => {
    const files = draftLibrary({
      "triggers/draft.ts": [
        `export const Draft = { watch: [], observe: (d: any) =>`,
        `  d.get("state:visit") === 1 ? { event: "retry", facts: { reason: "too short" } } : "drafted" };`,
        ``,
      ].join("\n"),
    });
    const seen: Array<{ entered?: string; previous?: string }> = [];
    const agents: AgentStates = {
      async run(visit) {
        seen.push({ entered: visit.ctx.enteredReason, previous: visit.ctx.previousReason });
        await visit.ctx.files.write("draft.md", `# Draft ${visit.ctx.visit}\n`);
      },
    };
    const { engine, hash } = await engineFor(files, { agents });
    const run = await engine.start({ process: hash, actor: user });
    expect(await run.finished).toEqual({ status: "completed", event: "drafted" });
    expect(seen).toEqual([
      { entered: undefined, previous: undefined },
      { entered: undefined, previous: "too short" },
    ]);
  });

  it("record each call; a resumed visit gets its agent job's outcome and is not called again", async () => {
    const files = draftLibrary({
      // The trigger never fires, so the run can stop after the call.
      "triggers/draft.ts": `export const Draft = { watch: [], observe: () => undefined };\n`,
    });
    const calls: EngineEvents["agent.call"][] = [];
    const seen: unknown[] = [];
    const agents: AgentStates = {
      async run(visit) {
        seen.push(visit.ctx.visit);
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
    expect(snapshot[0]).not.toHaveProperty("agentCalls");
    const record = await jobStore(first.runStore.files, "r1", "root").read("agent.Draft.1");
    expect(record).toMatchObject({ kind: "agent", status: "done", applied: true });

    const second = first.make();
    // The same hook object in a new engine: the resumed visit gets its job's outcome, uncalled.
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    await new Promise((r) => setTimeout(r, 20));
    expect(seen).toEqual([1]);
    await resumed.control.force("drafted", { actor: user });
    expect(await resumed.finished).toEqual({ status: "completed", event: "drafted" });
  });

  it("stage a call's writes: a crash mid-call leaves no partial file, and the visit fails", async () => {
    const files = draftLibrary();
    let wrote = false;
    // The first host dies mid-call: its agent wrote draft.md, then never ends.
    const dying: AgentStates = {
      async run(visit) {
        await visit.ctx.files.write("draft.md", "# Half a draft\n");
        wrote = true;
        await new Promise(() => {});
      },
    };
    const first = await engineFor(files, { agents: dying });
    const run = await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    await until(() => wrote);
    const data = `${dataFolder("r1", "root")}/draft.md`;
    expect(await first.runStore.files.exists(data)).toBe(false);
    const snapshot = run.snapshot();
    // Another host resumes the run: the call is not repeated, and fails (not idempotent).
    let called = false;
    const second = await engineFor(files, {
      runStore: first.runStore,
      agents: {
        async run() {
          called = true;
        },
      },
    });
    const resumed = await second.engine.resume({ run: "r1", owner: user, snapshot });
    expect(await resumed.finished).toEqual({ status: "failed", event: "failed" });
    expect(called).toBe(false);
    expect(await first.runStore.files.exists(data)).toBe(false);
    expect(second.steps.map((s) => s.facts)).toEqual([
      {
        check: "agent",
        message: "the agent state failed: interrupted: the host stopped during attempt 1",
      },
    ]);
    const record = await jobStore(first.runStore.files, "r1", "root").read("agent.Draft.1");
    expect(record).toMatchObject({ kind: "agent", status: "failed", recovery: "fail" });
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
