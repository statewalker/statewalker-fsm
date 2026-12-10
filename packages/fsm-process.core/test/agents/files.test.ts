// The agent's files: only what the call itself changed is recorded or undone. Other visits' writes
// during the call are left alone, and an aborted call leaves nothing behind.
import { describe, expect, it } from "vitest";
import { type AgentCall, createAgents, scriptedAdapter } from "../../src/agents/index.ts";
import type { RunStore } from "../../src/core/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

const encoder = new TextEncoder();
const write = (call: AgentCall, path: string, text: string) =>
  call.files.write(path, [encoder.encode(text)]);

async function exists(store: RunStore, path: string) {
  return store.files.exists(`/runs/r1/instances/root/data/${path}`);
}

describe("the agent's files", () => {
  it("leave alone what another visit writes during the call", async () => {
    // Draft is a composite agent state; its leaf Outline writes outline.md while Draft's agent works.
    const files = library(
      [
        {
          key: "Draft",
          outputs: { files: [{ path: "draft.md" }] },
          transitions: [
            ["", "*", "Outline"],
            ["Outline", "outlined", ""],
          ],
          states: [
            {
              key: "Outline",
              description: "Outline.",
              outcome: "Done.",
              outputs: { files: [{ path: "outline.md" }] },
              events: { outlined: "Done." },
            },
          ],
          events: { outlined: "Done." },
        },
      ],
      [
        ["", "*", "Draft"],
        ["Draft", "outlined", ""],
      ],
      {
        "prompts/Draft.md": "Write draft.md.\n",
        "handlers/main/outline.ts": [
          `export async function Outline(ctx: any) {`,
          `  await ctx.files.write("outline.md", "# Outline\\n");`,
          `  ctx.variables.outlined = true;`,
          `}`,
          ``,
        ].join("\n"),
        // Outline waits until the visit ends: its trigger never fires.
        "triggers/outline.ts": `export const Outline = { watch: [], observe: () => undefined };\n`,
      },
    );
    const agents = createAgents({
      adapters: {
        scripted: scriptedAdapter({
          standIns: {
            async Draft(call) {
              // Wait until Outline has written its file, then do the agent's work.
              await new Promise((r) => setTimeout(r, 20));
              await write(call, "/draft.md", "# Draft\n");
              await write(call, "/scratch.md", "notes");
              return { outputs: {} };
            },
          },
        }),
      },
    });
    const env = await engineFor(files, { agents });
    const calls: unknown[] = [];
    env.engine.bus.on("agent.call", (c) => {
      calls.push(c);
    });
    await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    await until(() => calls.length === 1);
    expect(await exists(env.runStore, "outline.md")).toBe(true);
    expect(await exists(env.runStore, "draft.md")).toBe(true);
    expect(await exists(env.runStore, "scratch.md")).toBe(false);
  });

  it("are undone when the call is aborted, and refuse writes once it ended", async () => {
    const files = library(
      [
        {
          key: "Draft",
          outputs: { files: [{ path: "draft.md" }] },
          events: { drafted: "Done.", stop: "Stop." },
        },
        {
          key: "After",
          events: { done: "Done." },
          outputs: { variables: [{ name: "after", required: false }] },
        },
      ],
      [
        ["", "*", "Draft"],
        ["Draft", "drafted", ""],
        ["Draft", "stop", "After"],
        ["After", "done", ""],
      ],
      {
        "prompts/Draft.md": "Write draft.md.\n",
        "triggers/draft.ts": `export const Draft = { watch: ["file:/draft.md"], observe: (d: any) => (d.get("file:/draft.md") !== undefined ? "drafted" : undefined) };\nexport const After = { watch: [], observe: () => "done" };\n`,
        // After lets a while pass before its trigger proposes "done".
        "handlers/main/after.ts": `export async function After() {\n  await new Promise((resolve) => setTimeout(resolve, 30));\n}\n`,
      },
    );
    let wrote = false;
    let late: unknown;
    let kept: AgentCall | undefined;
    const agents = createAgents({
      adapters: {
        scripted: scriptedAdapter({
          standIns: {
            async *Draft(call, { signal }) {
              kept = call;
              await write(call, "/draft.md", "# Half\n");
              wrote = true;
              // Ignores its signal for a while, then tries to write again.
              await new Promise((r) => setTimeout(r, 10));
              try {
                await write(call, "/draft.md", "# Late\n");
              } catch (error) {
                late = error;
              }
              void signal;
              yield { type: "result", outputs: {} };
            },
          },
        }),
      },
    });
    const env = await engineFor(files, { agents });
    const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    await until(() => wrote);
    await run.control.force("stop", { actor: user });
    await until(() => late !== undefined);
    expect(String(late)).toContain("the agent call has ended");
    expect(await exists(env.runStore, "draft.md")).toBe(false);
    expect(kept).toBeDefined();
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });
});
