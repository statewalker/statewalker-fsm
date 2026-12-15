// The debug surfaces: a debugger's Debug session and the run's Run control as A2UI surfaces over
// the view objects' A2UI profile, one connection per debugger, gated by `run.debug`. Every frame is checked
// against @a2ui/web_core's schemas and rendered by its processor, strictly.

import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { alice, apiSetup, grantsPolicy, until } from "../../src/conformance/api-scenarios.ts";
import { heldIn, stepsLibrary } from "../../src/conformance/control-scenarios.ts";
import type { Act, Actor } from "../../src/core/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { createDebugViews, type DebugViews } from "../../src/debug/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";
import { frameProblem, renderer } from "../hitl/support.ts";

const carol: Actor = { kind: "person", id: "carol" };
const dave: Actor = { kind: "person", id: "dave" };

async function setup() {
  /** The grants, changeable while debuggers are connected. */
  const grants: Record<string, Array<Act | "*">> = {
    alice: ["*"],
    carol: ["run.read"],
    dave: ["run.read", "run.debug"],
  };
  const s = await apiSetup(
    { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) },
    stepsLibrary(),
    grantsPolicy(grants),
  );
  await s.api.publish(alice, s.bundles);
  await s.api.start(alice, { process: "Steps", runId: "r1", paused: true });
  await heldIn(s.api, alice, "r1");
  return { ...s, grants, views: createDebugViews(s.api) };
}

async function connect(views: DebugViews, run: string, actor: Actor) {
  const { port1, port2 } = new MessageChannel();
  const problems: string[] = [];
  const render = renderer(problems);
  const client = new ClientStub(`${actor.id}-client`);
  client.onFrame((direction, frame) => {
    const problem = frameProblem(direction, frame);
    if (problem) problems.push(problem);
    if (direction === "in") render(frame);
  });
  const stop = await views.connect(run, actor, port1);
  client.connect(port2);
  return {
    client,
    problems,
    close() {
      stop();
      client.close();
      port1.close();
      port2.close();
    },
  };
}

type Model = Record<string, unknown> & {
  view?: { instances: Array<{ machine: { path: string[] } }>; watches: unknown[] };
  control?: { status: string; held: unknown[] };
};
const model = (client: ClientStub, id: string) => client.model(id) as Model;
const path = (client: ClientStub) => model(client, "session").view?.instances[0]?.machine.path;
const run = (client: ClientStub, surface: string, name: string, value?: unknown) =>
  client.run(surface, {
    name,
    context: { base: client.version(surface), ...(value ? { value } : {}) },
  });

describe("debug surfaces", () => {
  it("are refused without run.debug", async () => {
    const { views } = await setup();
    await expect(views.connect("r1", carol, new MessageChannel().port1)).rejects.toMatchObject({
      name: "AccessDeniedError",
    });
  });

  it("show the debugger's session and the run's Run control; moving the cursor only reads", async () => {
    const { api, views } = await setup();
    const c = await connect(views, "r1", alice);
    await until(() => c.client.surfaceIds().length === 2, "the two surfaces");
    expect(c.client.surfaceIds().sort()).toEqual(["control", "session"]);
    expect(path(c.client)).toEqual(["Steps", "Main", "Prep"]);
    expect(model(c.client, "control").control?.status).toBe("paused");

    await run(c.client, "control", "step");
    await until(
      () => JSON.stringify(path(c.client)) === JSON.stringify(["Steps", "Main", "Inner", "A"]),
      "the session follows the step",
    );
    const [step0] = (await api.history(alice, "r1")).entries.filter((e) => e.type === "step");
    const written = await c.client.write("session", "/cursor", step0.stamp);
    expect(written.accepted).toBe(true);
    await until(
      () => JSON.stringify(path(c.client)) === JSON.stringify(["Steps", "Main", "Prep"]),
      "the session at the cursor",
    );
    expect((await api.instances(alice, "r1"))[0].machine.path).toEqual([
      "Steps",
      "Main",
      "Inner",
      "A",
    ]);
    await c.client.write("session", "/watches", ["state"]);
    await until(
      () =>
        JSON.stringify(model(c.client, "session").view?.watches) ===
        JSON.stringify([{ expression: "state", values: [{ instance: "root", value: "Prep" }] }]),
      "the watch at the cursor",
    );
    const refused = await c.client.write("session", "/cursor", "not a stamp");
    expect(refused).toMatchObject({ accepted: false, refusal: "invalid" });

    // Restart from here at the cursor.
    const restarted = await run(c.client, "session", "restart", { runId: "r2" });
    expect(restarted.accepted).toBe(true);
    await until(
      async () => (await api.run(alice, "r2").catch(() => undefined))?.status === "completed",
      "r2",
    );
    expect((await api.run(alice, "r2")).alternativeOf?.run).toBe("r1");

    await run(c.client, "control", "continue");
    await until(async () => (await api.run(alice, "r1")).status === "completed", "the end");
    expect(c.problems).toEqual([]);
    c.close();
  });

  it("give Run control's acts to run.control only, and each debugger its own session", async () => {
    const { api, views } = await setup();
    const a = await connect(views, "r1", alice);
    const d = await connect(views, "r1", dave);
    await until(
      () => d.client.surfaceIds().length === 2 && a.client.surfaceIds().length === 2,
      "surfaces",
    );
    const stepped = await run(d.client, "control", "step");
    expect(stepped).toMatchObject({ accepted: false });
    const [step0] = (await api.history(alice, "r1")).entries.filter((e) => e.type === "step");
    await d.client.write("session", "/cursor", step0.stamp);
    await until(() => model(d.client, "session").cursor === step0.stamp, "dave's cursor");
    expect(model(a.client, "session").cursor ?? null).toBeNull();
    const restarted = await run(d.client, "session", "restart", { runId: "r3" });
    expect(restarted).toMatchObject({ accepted: false });
    a.close();
    d.close();
    await api.continue(alice, "r1");
  });

  it("survive a debugger losing run.debug: its changes are refused, nothing is left failing", async () => {
    const { api, views, grants } = await setup();
    await api.step(alice, "r1");
    await heldIn(api, alice, "r1");
    const d = await connect(views, "r1", dave);
    await until(() => d.client.surfaceIds().length === 2, "surfaces");
    const [step0] = (await api.history(alice, "r1")).entries.filter((e) => e.type === "step");
    grants.dave = ["run.read"];
    await d.client.write("session", "/cursor", step0.stamp);
    await until(
      () => String(model(d.client, "session").problem ?? "").includes("AccessDeniedError"),
      "the refusal shown",
    );
    expect(model(d.client, "session").cursor ?? null).toBeNull();
    // Access back: the next change applies.
    grants.dave = ["run.read", "run.debug"];
    await d.client.write("session", "/cursor", step0.stamp);
    await until(
      () => JSON.stringify(path(d.client)) === JSON.stringify(["Steps", "Main", "Prep"]),
      "the session at the cursor",
    );
    expect(model(d.client, "session").problem ?? null).toBeNull();
    d.close();
    await api.continue(alice, "r1");
  });
});
