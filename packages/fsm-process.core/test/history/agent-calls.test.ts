// Agent calls in history: each call is an `agent` entry (with the variables it changed), restore
// folds it into the snapshot's agent-call marks, the reasons states were left with survive a
// restore, and a resumed run keeps its adapter binding and does not call a recorded visit again.
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import type { AgentStates, AgentVisit } from "../../src/core/index.ts";
import { createHistory, type History, type HistoryEntry } from "../../src/history/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

/**
 * Draft is an agent state that sets `title` and writes draft.md; its trigger rejects the first
 * visit with a reason, then waits until it is told to finish (variable `finish`).
 */
function draftLibrary() {
  return library(
    [
      {
        key: "Draft",
        outputs: { files: [{ path: "draft.md" }], variables: [{ name: "title" }] },
        events: { drafted: "The draft is written.", retry: "Try again." },
      },
    ],
    [
      ["", "*", "Draft"],
      ["Draft", "drafted", ""],
      ["Draft", "retry", "Draft"],
    ],
    {
      "prompts/Draft.md": "Write draft.md.\n",
      "triggers/draft.ts": [
        `export async function Draft(ctx: any) {`,
        `  if (ctx.visit === 1) return { event: "retry", facts: { reason: "too short" } };`,
        `  await new Promise((resolve) => ctx.signal.addEventListener("abort", resolve));`,
        `}`,
        ``,
      ].join("\n"),
    },
  );
}

/** A hand-made hook: one call per visit, unless the visit recorded one already. */
function hook(seen: AgentVisit[]): AgentStates {
  return {
    async run(visit) {
      seen.push(visit);
      if (visit.recorded) return;
      visit.ctx.variables.title = `Draft ${visit.ctx.visit}`;
      await visit.ctx.files.write("draft.md", `# Draft ${visit.ctx.visit}\n`);
      await visit.record({
        call: 1,
        adapter: "hand",
        model: "m1",
        prompt: `visit ${visit.ctx.visit}: ${visit.ctx.previousReason ?? "first"}`,
        events: [{ type: "tool", name: "write", input: { path: "draft.md" } }],
        outputs: { title: `Draft ${visit.ctx.visit}` },
        usage: { outputTokens: 10 },
      });
    },
  };
}

async function setup(seen: AgentVisit[]) {
  let history: History | undefined;
  const env = await engineFor(draftLibrary(), {
    agents: hook(seen),
    extensions: (store) => {
      history = createHistory(store, { vcs: webrunVcs() });
      return [history.extension];
    },
  });
  return { ...env, history: () => history as History };
}

async function entries(history: History) {
  const out: HistoryEntry[] = [];
  for await (const e of history.entries("r1", "root")) out.push(e);
  return out;
}

describe("agent calls in history", () => {
  it("are recorded as agent entries with the variables they changed", async () => {
    const seen: AgentVisit[] = [];
    const env = await setup(seen);
    await env.engine.start({
      process: env.hash,
      actor: user,
      runId: "r1",
      agents: { default: "hand" },
    });
    await until(() => seen.length === 2);
    const history = env.history();
    const agentEntries = (await entries(history)).filter((e) => e.type === "agent");
    expect(agentEntries.length).toBe(2);
    expect(agentEntries[1]).toMatchObject({
      type: "agent",
      instance: "root",
      state: "Draft",
      visit: 2,
      call: 1,
      adapter: "hand",
      model: "m1",
      prompt: "visit 2: too short",
      events: [{ type: "tool", name: "write", input: { path: "draft.md" } }],
      outputs: { title: "Draft 2" },
      usage: { outputTokens: 10 },
    });
    // The write came first, and carried the variable change.
    const all = await entries(history);
    const i = all.findIndex((e) => e.stamp === agentEntries[0].stamp);
    expect(all[i - 1]).toMatchObject({ type: "write", variables: { set: { title: "Draft 1" } } });
  });

  it("are folded by restore, with the reasons states were left with", async () => {
    const seen: AgentVisit[] = [];
    const env = await setup(seen);
    await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    await until(() => seen.length === 2);
    const history = env.history();
    let last: HistoryEntry | undefined;
    for (const e of await entries(history)) if (e.type === "agent") last = e;
    const state = await history.restore("r1", last?.stamp);
    expect(state.instances[0]).toMatchObject({
      variables: { title: "Draft 2" },
      agentCalls: [{ state: "Draft", visit: 2, calls: 1 }],
      reasons: { Draft: "too short" },
    });
    expect(await state.read("root", "draft.md")).toBe("# Draft 2\n");
  });

  it("resume a run with its binding, without calling a recorded visit again", async () => {
    const seen: AgentVisit[] = [];
    const env = await setup(seen);
    await env.engine.start({
      process: env.hash,
      actor: user,
      runId: "r1",
      agents: { default: "hand", states: { Draft: "other" } },
    });
    await until(() => seen.length === 2);
    // Another engine, with its own history, resumes the run from the run store.
    env.make();
    const resumed = await env.history().resume("r1");
    await until(() => seen.length === 3);
    expect(seen[2].recorded).toEqual({ state: "Draft", visit: 2, calls: 1 });
    expect(seen[2].binding).toEqual({ default: "hand", states: { Draft: "other" } });
    expect(seen[2].ctx.previousReason).toBe("too short");
    await resumed.control.force("drafted", { actor: user });
    expect(await resumed.finished).toEqual({ status: "completed", event: "drafted" });
  });
});
