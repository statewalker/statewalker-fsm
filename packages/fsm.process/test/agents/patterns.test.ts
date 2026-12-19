// An agent state's output entry may be a pattern (statewalker-fsm#428): every file the call wrote
// that the pattern matches is kept and recorded; any other change is still undone.
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { type AgentCall, createAgents, scriptedAdapter } from "../../src/agents/index.ts";
import type { RunStore } from "../../src/core/index.ts";
import { createHistory } from "../../src/history/index.ts";
import { engineFor, library, user } from "../helpers.ts";

const encoder = new TextEncoder();
const write = (call: AgentCall, path: string, text: string) =>
  call.files.write(path, [encoder.encode(text)]);
const exists = (store: RunStore, path: string) =>
  store.files.exists(`/runs/r1/instances/root/data/${path}`);

/** A one-state chart: `Plan` declares `outputs`, its agent runs `work`. */
async function runPlan(outputs: Record<string, unknown>, work: (call: AgentCall) => Promise<void>) {
  const files = library(
    [{ key: "Plan", outputs, events: { done: "Done." } }],
    [
      ["", "*", "Plan"],
      ["Plan", "done", ""],
    ],
    {
      "prompts/Plan.md": "Split the work into issues.\n",
      "triggers/plan.ts": `export const Plan = { watch: [], observe: () => "done" };\n`,
    },
  );
  const logs: string[] = [];
  const agents = createAgents({
    adapters: {
      scripted: scriptedAdapter({
        standIns: {
          async Plan(call) {
            await work(call);
            return { outputs: {} };
          },
        },
      }),
    },
  });
  const history = { current: undefined as ReturnType<typeof createHistory> | undefined };
  const env = await engineFor(files, {
    agents,
    extensions: (store) => {
      history.current = createHistory(store, { vcs: webrunVcs() });
      return [history.current.extension];
    },
  });
  env.engine.bus.on("log", (l: { message?: string }) => {
    if (l.message) logs.push(l.message);
  });
  const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
  const finished = await run.finished;
  const entries: Record<string, unknown>[] = [];
  for await (const e of (history.current as ReturnType<typeof createHistory>).entries("r1", "root"))
    entries.push(e as unknown as Record<string, unknown>);
  return { finished, env, entries, steps: env.steps, logs };
}

describe("an agent state with a pattern output (#428)", () => {
  it("keeps and records every matching file, and still undoes the others", async () => {
    const { finished, env, entries } = await runPlan(
      { files: [{ path: "issues/*.md" }] },
      async (call) => {
        await write(call, "/issues/01-parse.md", "# Parse\n");
        await write(call, "/issues/02-emit.md", "# Emit\n");
        await write(call, "/issues/deep/03.md", "# Deep\n");
        await write(call, "/scratch.md", "notes");
      },
    );
    expect(finished).toEqual({ status: "completed", event: "done" });
    expect(await exists(env.runStore, "issues/01-parse.md")).toBe(true);
    expect(await exists(env.runStore, "issues/02-emit.md")).toBe(true);
    expect(await exists(env.runStore, "issues/deep/03.md")).toBe(false);
    expect(await exists(env.runStore, "scratch.md")).toBe(false);
    // The history's write entries are the ordinary ones: one per kept file, by its own path.
    const writes = entries.filter((e) => e.type === "write").map((e) => e.path);
    expect(writes.sort()).toEqual(["issues/01-parse.md", "issues/02-emit.md"]);
    // The outputs baseline keys the pattern; nothing matched when the visit started.
    const outputs = entries.find((e) => e.type === "outputs");
    expect(outputs?.entry).toEqual({ "file:issues/*.md": null });
  });

  it("fails a required pattern no file matches after the call", async () => {
    const { finished, steps } = await runPlan(
      { files: [{ path: "issues/*.md" }] },
      async (call) => {
        await write(call, "/scratch.md", "notes");
      },
    );
    expect(finished).toEqual({ status: "failed", event: "failed" });
    expect(JSON.stringify(steps[0].facts)).toContain("the agent left outputs missing: issues/*.md");
  });

  it("counts a written matching file as produced when every output is optional (#317)", async () => {
    const { finished } = await runPlan(
      { files: [{ path: "docs/adr/**", required: false }] },
      async (call) => {
        await write(call, "/docs/adr/0001-x.md", "# X\n");
      },
    );
    expect(finished).toEqual({ status: "completed", event: "done" });
  });

  it("still fails an all-optional pattern state whose call wrote nothing matching (#317)", async () => {
    const { finished, steps } = await runPlan(
      { files: [{ path: "docs/adr/**", required: false }] },
      async () => {},
    );
    expect(finished).toEqual({ status: "failed", event: "failed" });
    expect(JSON.stringify(steps[0].facts)).toContain("produced none of its declared outputs");
  });
});
