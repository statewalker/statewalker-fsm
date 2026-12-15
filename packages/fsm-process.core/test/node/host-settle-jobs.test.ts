// statewalker-fsm#361: a hosted run whose root opened a request while a child's agent call was
// still at work settled as `waiting`: the CLI then exited and killed the call. A request open in
// one instance is a wait only once no other instance has work in flight.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { AgentStates } from "../../src/core/index.ts";
import { buildLibrary, singleUserPolicy } from "../../src/index.ts";
import { createNodeHost, type NodeHost, nodeBundler } from "../../src/node/index.ts";

const me = { kind: "person" as const, id: "me" };
const roots: string[] = [];
const hosts: NodeHost[] = [];
afterEach(async () => {
  for (const host of hosts.splice(0)) await host.close();
  for (const dir of roots.splice(0)) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * `Root` spawns a `Slow` child and opens the form `ok` at once; it ends once the child completed
 * and the form is answered. `Slow` is an agent state whose call sets `done`; with `childForm`, its
 * handler opens a form `note` first, which no one answers.
 */
function library(childForm = false) {
  return {
    "Root/process.json": json({
      name: "Root",
      version: 1,
      description: "Ask while a child works.",
    }),
    "Root/process.fsm.json": json({
      key: "Root",
      description: "Ask while a child works.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "done", ""],
      ],
      states: [
        {
          key: "Wait",
          description: "Spawn the child and ask.",
          outcome: "Both ended.",
          spawns: ["Slow"],
          outputs: { variables: [{ name: "ok" }] },
          events: { done: "The child completed and the form is answered." },
          asks: { ok: { kind: "approval", message: "Approve?" } },
        },
      ],
    }),
    "Root/handlers/main/wait.ts": [
      `export async function Wait(ctx: any) {`,
      `  ctx.spawn("slow", { process: "Slow" });`,
      `  ctx.form("ok");`,
      `}`,
      ``,
    ].join("\n"),
    "Root/triggers/wait.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Wait = observe({ watch: ["child:*", "form:ok"] }, (d) => {`,
      `  const kids = d.list("child:").map((c) => d.get("child:" + c.name) as any);`,
      `  const r: any = d.get("form:ok");`,
      `  if (!kids.length || kids.some((k) => k.status !== "completed")) return undefined;`,
      `  if (r?.status !== "answered") return undefined;`,
      `  return { event: "done", assign: { ok: r.answer.value.decision } };`,
      `});`,
      ``,
    ].join("\n"),
    "Slow/process.json": json({ name: "Slow", version: 1, description: "A slow agent." }),
    "Slow/process.fsm.json": json({
      key: "Slow",
      description: "A slow agent.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Think"],
        ["Think", "done", ""],
      ],
      states: [
        {
          key: "Think",
          description: "Think for a while.",
          outcome: "Thought.",
          outputs: { variables: [{ name: "done" }] },
          events: { done: "Thought." },
          ...(childForm ? { asks: { note: { kind: "approval", message: "Note?" } } } : {}),
        },
      ],
    }),
    "Slow/prompts/Think.md": "Think.\n",
    ...(childForm
      ? {
          "Slow/handlers/main/think.ts": [
            `export async function Think(ctx: any) {`,
            `  ctx.form("note");`,
            `}`,
            ``,
          ].join("\n"),
        }
      : {}),
    "Slow/triggers/think.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Think = observe({ watch: ["var:done"] }, (d) => (d.get("var:done") ? "done" : undefined));`,
      ``,
    ].join("\n"),
  };
}

describe("a hosted run's settle (statewalker-fsm#361)", { timeout: 20_000 }, () => {
  it.each([
    ["a request is open", false],
    ["the child itself has a form open that its call does not wait for", true],
  ])("is not waiting while a child's agent call is at work, though %s", async (_, childForm) => {
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    let calls = 0;
    const agents: AgentStates = {
      async run(visit) {
        calls++;
        await released;
        visit.ctx.variables.done = true;
      },
    };
    const built = await buildLibrary(library(childForm), { bundler: nodeBundler() });
    expect(built.issues.filter((i) => i.severity === "error")).toEqual([]);
    const dir = await mkdtemp(join(tmpdir(), "fsm-settle-"));
    roots.push(dir);
    const h = await createNodeHost({
      home: dir,
      actor: me,
      policy: singleUserPolicy(me),
      lease: { ttl: 1_000 },
      agents: () => agents,
    });
    hosts.push(h);
    await h.publish(built.bundles);
    const run = await h.start("Root", { runId: "r1" });

    const settled = run.settle({ idle: 100 });
    const early = await Promise.race([
      settled,
      new Promise((resolve) => setTimeout(() => resolve("still at work"), 1_000)),
    ]);
    expect(calls).toBe(1);
    expect(run.openRequests().map((r) => r.key)).toEqual(childForm ? ["ok", "note"] : ["ok"]);
    // The form has been open for ten idle periods, but the child's call is still running.
    expect(early).toBe("still at work");

    release();
    // Once the call is done, the run waits for the answer only.
    expect(await settled).toBe("waiting");
  });
});
