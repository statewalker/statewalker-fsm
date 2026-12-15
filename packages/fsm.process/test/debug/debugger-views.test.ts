// The debugger's surfaces (statewalker-root#668): one surface per panel, each projecting one
// engine object, every one carrying the debugger's context so a panel works alone. Commands move
// the cursor behind the live edge and drive Run control at it; finished runs are read-only; a
// definition opens without a run and starts paused. Every frame is checked against
// @a2ui/web_core's schemas (the custom components are rendered by fsm.process.view-shadcn's tests).

import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { alice, apiSetup, grantsPolicy, until } from "../../src/conformance/api-scenarios.ts";
import { chartLibrary, heldIn, stepsLibrary } from "../../src/conformance/control-scenarios.ts";
import type { Actor } from "../../src/core/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import {
  createDebuggerViews,
  DEBUGGER_PANEL_NAMES,
  DEBUGGER_PANELS,
  type DebuggerContext,
  type DebuggerModels,
  type DebuggerPanel,
  type DebuggerTarget,
  type DebuggerViews,
} from "../../src/debug/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";
import { frameProblem } from "../hitl/support.ts";

const carol: Actor = { kind: "person", id: "carol" };

/** `Fan` spawns five `Leaf` children in `Spread`, then waits in `Wait` for ever; a Leaf waits in
 * `Rest` for ever. */
function fanLibrary() {
  return {
    ...chartLibrary(
      "Fan",
      {
        transitions: [
          ["", "*", "Spread"],
          ["Spread", "spread", "Wait"],
        ],
        states: [
          {
            key: "Spread",
            spawns: ["Leaf"],
            outputs: { variables: [{ name: "spread", description: "The leaves are spawned." }] },
            events: { spread: "Spread." },
          },
          { key: "Wait", events: {} },
        ],
      },
      {
        "handlers/main/spread.ts": `export async function Spread(ctx: any) {\n  for (let i = 0; i < 5; i++) ctx.spawn("leaf" + i, { process: "Leaf" });\n}\n`,
        "triggers/spread.ts": `export const Spread = { watch: [], observe: () => undefined };\n`,
        "triggers/wait.ts": `export const Wait = { watch: [], observe: () => undefined };\n`,
      },
    ),
    ...chartLibrary(
      "Leaf",
      { transitions: [["", "*", "Rest"]], states: [{ key: "Rest", events: {} }] },
      { "triggers/rest.ts": `export const Rest = { watch: [], observe: () => undefined };\n` },
    ),
  };
}

async function setup(files: Record<string, string> = stepsLibrary()) {
  const s = await apiSetup(
    { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) },
    files,
    grantsPolicy({ alice: ["*"], carol: ["run.read"] }),
  );
  await s.api.publish(alice, s.bundles);
  return { ...s, views: createDebuggerViews(s.api) };
}

async function connect(views: DebuggerViews, target: DebuggerTarget, actor: Actor = alice) {
  const { port1, port2 } = new MessageChannel();
  const problems: string[] = [];
  const client = new ClientStub(`${actor.id}-debugger`);
  client.onFrame((direction, frame) => {
    const problem = frameProblem(direction, frame);
    if (problem) problems.push(problem);
  });
  const stop = await views.connect(target, actor, port1);
  client.connect(port2);
  await until(
    () => DEBUGGER_PANEL_NAMES.every((p) => client.surfaceIds().includes(p)),
    "every panel",
  );
  const model = <P extends DebuggerPanel>(panel: P) =>
    client.model(panel) as unknown as DebuggerModels[P] & { context: DebuggerContext };
  const act = (panel: DebuggerPanel, name: string, value?: unknown) =>
    client.run(panel, { name, context: (value === undefined ? {} : { value }) as never });
  return {
    client,
    problems,
    model,
    act,
    close() {
      stop();
      client.close();
      port1.close();
      port2.close();
    },
  };
}

const rootPath = (c: Awaited<ReturnType<typeof connect>>) =>
  c.model("chart").instances?.find((i) => i.instance === "root")?.path;

describe("debugger surfaces", () => {
  it("are refused without run.debug", async () => {
    const { api, views } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1", paused: true });
    await expect(
      views.connect({ run: "r1" }, carol, new MessageChannel().port1),
    ).rejects.toMatchObject({ name: "AccessDeniedError" });
  });

  it("are one surface per panel, each with its custom component and the debugger's context", async () => {
    const { api, views } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1", paused: true });
    await heldIn(api, alice, "r1");
    const c = await connect(views, { run: "r1" });
    expect(c.client.surfaceIds().sort()).toEqual([...DEBUGGER_PANEL_NAMES].sort());
    for (const panel of DEBUGGER_PANEL_NAMES) {
      const components = JSON.stringify(c.client.surface(panel)?.components);
      expect(components).toContain(DEBUGGER_PANELS[panel].component);
      expect(c.model(panel).context).toMatchObject({
        mode: "live",
        process: "Steps",
        run: "r1",
        live: true,
      });
    }
    expect(rootPath(c)).toEqual(["Steps", "Main", "Prep"]);
    expect(c.model("toolbar").control?.status).toBe("paused");
    expect(c.model("held").held.map((h) => h.instance)).toEqual(["root"]);
    expect(c.model("history").entries.length).toBeGreaterThan(0);
    // The timeline is read after the other panels (statewalker-fsm#246).
    await until(() => c.model("timeline").timeline !== null, "the timeline");
    expect(c.model("timeline").timeline.visits.map((v) => v.state)).toContain("Prep");
    expect(c.model("tree").tree).toMatchObject({ instance: "root", process: "Steps" });
    expect(Object.keys(c.model("chart").charts)).toHaveLength(1);
    expect(c.model("data").instance).toMatchObject({ instance: "root", process: "Steps" });
    expect(c.problems).toEqual([]);
    c.close();
  });

  it("at the live edge drive Run control; behind it move the cursor and fire nothing", async () => {
    const { api, views } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1", paused: true });
    await heldIn(api, alice, "r1");
    const c = await connect(views, { run: "r1" });

    // At the live edge: a step commits the held proposal.
    expect((await c.act("toolbar", "step", { kind: "into" })).accepted).toBe(true);
    await until(
      () => JSON.stringify(rootPath(c)) === JSON.stringify(["Steps", "Main", "Inner", "A"]),
      "the step",
    );
    // Seek to the first step: the debugger is behind the live edge.
    const [first] = (await api.history(alice, "r1")).entries.filter((e) => e.type === "step");
    expect((await c.act("history", "seek", { stamp: first.stamp })).accepted).toBe(true);
    await until(() => c.model("toolbar").context.cursor === first.stamp, "the cursor");
    expect(c.model("toolbar").context.mode).toBe("recorded");
    expect(rootPath(c)).toEqual(["Steps", "Main", "Prep"]);

    // Behind the edge a step moves the cursor forward; the engine does not move.
    const engineBefore = (await api.history(alice, "r1")).entries.length;
    await c.act("toolbar", "step", { kind: "into" });
    await until(
      () => JSON.stringify(rootPath(c)) === JSON.stringify(["Steps", "Main", "Inner", "A"]),
      "the cursor moved forward",
    );
    expect((await api.history(alice, "r1")).entries.length).toBe(engineBefore);
    expect((await api.instances(alice, "r1"))[0].machine.path).toEqual([
      "Steps",
      "Main",
      "Inner",
      "A",
    ]);
    // Back moves it back.
    await c.act("toolbar", "back", {});
    await until(
      () => JSON.stringify(rootPath(c)) === JSON.stringify(["Steps", "Main", "Prep"]),
      "the cursor moved back",
    );
    // Continue behind the edge goes to the live edge, firing nothing.
    await c.act("toolbar", "continue");
    await until(() => c.model("toolbar").context.mode === "live", "the live edge");
    expect(c.model("toolbar").context.cursor).toBeUndefined();
    expect(c.model("toolbar").control?.status).toBe("paused");
    expect(c.problems).toEqual([]);
    c.close();
  });

  it("share the picked state between connections of one Debug session, not with another session", async () => {
    const { api, views } = await setup(fanLibrary());
    await api.start(alice, { process: "Fan", runId: "r1" });
    await until(async () => (await api.instances(alice, "r1")).length === 6, "the children");
    const a = await connect(views, { run: "r1" });
    const session = a.model("tree").context.session as string;
    expect(session).toBeTruthy();
    const b = await connect(views, { run: "r1", session });
    const other = await connect(views, { run: "r1" });

    expect((await a.act("tree", "pick", { instance: "root.1" })).accepted).toBe(true);
    for (const c of [a, b]) {
      await until(
        () => DEBUGGER_PANEL_NAMES.every((p) => c.model(p).context.picked?.instance === "root.1"),
        "every panel follows the pick",
      );
    }
    expect(b.model("data").instance).toMatchObject({ instance: "root.1", process: "Leaf" });
    expect(other.model("tree").context.picked).toBeUndefined();
    // the picked state is a Debug session field: the engine API reads it
    expect((await api.session(alice, session)).picked).toMatchObject({ instance: "root.1" });
    for (const c of [a, b, other]) c.close();
  });

  it("group a parent's children per spawning state and expand them a page at a time", async () => {
    const { api, views } = await setup(fanLibrary());
    await api.start(alice, { process: "Fan", runId: "r1" });
    await until(async () => (await api.instances(alice, "r1")).length === 6, "the children");
    const c = await connect(views, { run: "r1" });
    await until(() => c.model("tree").tree?.groups.length === 1, "one group");
    const [group] = c.model("tree").tree?.groups ?? [];
    expect(group).toMatchObject({ process: "Leaf", state: "Spread", count: 5 });
    expect(group.label).toMatch(/^Leaf ×5: /);
    expect(group.members).toBeUndefined();
    await c.act("tree", "expand", { group: group.key });
    await until(() => c.model("tree").tree?.groups[0].members?.length === 5, "the members");
    expect(c.model("tree").expanded).toEqual([group.key]);
    await c.act("tree", "collapse", { group: group.key });
    await until(() => c.model("tree").tree?.groups[0].members === undefined, "collapsed");
    c.close();
  });

  it("show finished runs read-only: commands move the cursor, Run control's acts are refused", async () => {
    const { api, views } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1" });
    await until(async () => (await api.run(alice, "r1")).status === "completed", "the end");
    const c = await connect(views, { run: "r1" });
    expect(c.model("toolbar").context).toMatchObject({ mode: "recorded", live: false });
    expect(c.model("toolbar").control).toBeNull();
    const steps = (await api.history(alice, "r1")).entries.filter((e) => e.type === "step");
    await c.act("history", "seek", { stamp: steps[0].stamp });
    await until(() => c.model("toolbar").context.cursor === steps[0].stamp, "the cursor");
    await c.act("toolbar", "step", { kind: "into" });
    await until(() => c.model("toolbar").context.cursor === steps[1].stamp, "a step forward");
    expect(await c.act("toolbar", "pause")).toMatchObject({ accepted: false });
    // an ended instance picks its process's own state
    await c.act("history", "seek", { stamp: null });
    expect((await c.act("tree", "pick", { instance: "root" })).accepted).toBe(true);
    await until(() => c.model("data").context.picked?.state === "Steps", "the ended root picked");
    expect(
      await c.act("breakpoints", "set", { breakpoints: [{ kind: "state", state: "A" }] }),
    ).toMatchObject({ accepted: false });
    expect(await c.act("held", "release", { instance: "root" })).toMatchObject({
      accepted: false,
    });
    c.close();
  });

  it("show the history while the timeline is still read, then the timeline (statewalker-fsm#246)", async () => {
    // The timeline folds the visits open at the window's start: on a first open of a run of
    // 1,000,000 entries, 3.6 s that the history and the other panels waited for.
    const { api } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1" });
    await until(async () => (await api.run(alice, "r1")).status === "completed", "the end");
    let open!: () => void;
    const gate = new Promise<void>((resolve) => {
      open = resolve;
    });
    const views = createDebuggerViews({
      ...api,
      timeline: async (...args: Parameters<typeof api.timeline>) => {
        await gate;
        return api.timeline(...args);
      },
    });
    const c = await connect(views, { run: "r1" });
    expect(c.model("history").entries.length).toBeGreaterThan(0);
    expect(c.model("tree").tree).toMatchObject({ instance: "root" });
    expect(c.model("timeline").timeline).toBeNull();
    open();
    await until(() => (c.model("timeline").timeline?.visits.length ?? 0) > 0, "the timeline");
    expect(c.problems).toEqual([]);
    c.close();
  });

  it("set breakpoints and watches, release held events, and evaluate the console", async () => {
    const { api, views } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1", paused: true });
    await heldIn(api, alice, "r1");
    const c = await connect(views, { run: "r1" });
    await c.act("breakpoints", "set", { breakpoints: [{ kind: "state", state: "B" }] });
    await until(() => c.model("breakpoints").breakpoints.length === 1, "the breakpoint");
    expect(c.model("breakpoints").breakpoints[0]).toMatchObject({ kind: "state", state: "B" });
    await c.act("watches", "set", { watches: ["state"] });
    await until(
      () => c.model("watches").watches[0]?.values[0]?.value === "Prep",
      "the watch at the cursor",
    );
    await c.act("held", "release", { instance: "root" });
    await until(() => c.model("watches").watches[0]?.values[0]?.value === "A", "the release");
    await c.act("console", "query", { expression: "size(path)" });
    await until(() => c.model("console").results.length === 1, "the result");
    expect(c.model("console").results[0]).toMatchObject({
      expression: "size(path)",
      values: [{ instance: "root", value: 4 }],
    });
    await c.act("console", "query", { expression: "path[" });
    await until(() => c.model("console").results.length === 2, "the error");
    expect(c.model("console").results[1].error).toBeTruthy();
    await c.act("console", "clear");
    await until(() => c.model("console").results.length === 0, "cleared");
    // Continue runs to the breakpoint.
    await c.act("toolbar", "continue");
    await until(() => c.model("toolbar").control?.stopped?.reason === "breakpoint", "the stop");
    expect(c.problems).toEqual([]);
    c.close();
  });

  it("open a definition without a run, and start it paused", async () => {
    const { api, views } = await setup();
    const c = await connect(views, { process: "Steps" });
    expect(c.model("toolbar").context).toMatchObject({
      mode: "definition",
      process: "Steps",
      live: false,
    });
    expect(c.model("tree").tree).toBeNull();
    expect(Object.values(c.model("chart").charts)).toHaveLength(1);
    expect(c.model("chart").instances).toEqual([]);
    expect(await c.act("toolbar", "step")).toMatchObject({ accepted: false });
    expect((await c.act("toolbar", "start", { paused: true })).accepted).toBe(true);
    await until(() => typeof c.model("toolbar").started === "string", "the run");
    const run = c.model("toolbar").started as string;
    expect((await api.control(alice, run)).status).toBe("paused");
    c.close();
  });

  it("refuse to join a session of another run; detach only the sessions they attached", async () => {
    const { api, views } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1", paused: true });
    await api.start(alice, { process: "Steps", runId: "r2", paused: true });
    const other = await api.attach(alice, "r2");
    await expect(
      views.connect({ run: "r1", session: other.id }, alice, new MessageChannel().port1),
    ).rejects.toMatchObject({ name: "RangeError" });
    // a session attached elsewhere, joined and left: still there
    const joined = await connect(views, { run: "r2", session: other.id });
    joined.close();
    await new Promise((r) => setTimeout(r, 20));
    expect((await api.session(alice, other.id)).id).toBe(other.id);
    // a session these views attached, left by its last connection: detached
    const own = await connect(views, { run: "r1" });
    const id = own.model("tree").context.session as string;
    own.close();
    await until(
      async () =>
        (await api.session(alice, id).catch((e: Error) => e.name)) === "UnknownSessionError",
      "the detach",
    );
  });

  it("step over and out behind the live edge follow the instance in focus", async () => {
    const { api, views } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1" });
    await until(async () => (await api.run(alice, "r1")).status === "completed", "the end");
    const c = await connect(views, { run: "r1" });
    const steps = (await api.history(alice, "r1")).entries.filter((e) => e.type === "step");
    // steps: start → Prep, go → Inner/A, a → B, b → Final, fin → end
    const at = (i: number) => steps[i].stamp;
    await c.act("history", "seek", { stamp: at(1) });
    await until(() => c.model("toolbar").context.cursor === at(1), "at A");
    await c.act("toolbar", "step", { kind: "over" });
    await until(() => c.model("toolbar").context.cursor === at(2), "over to B");
    await c.act("toolbar", "step", { kind: "out" });
    await until(() => c.model("toolbar").context.cursor === at(3), "out of Inner");
    await c.act("toolbar", "back", { kind: "over" });
    await until(() => c.model("toolbar").context.cursor === at(2), "back over");
    c.close();
  });

  it("restart from the cursor, force an event, and change the history window", async () => {
    const { api, views } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1", paused: true });
    await heldIn(api, alice, "r1");
    const c = await connect(views, { run: "r1" });
    // force: the held proposal's event, committed by the debugger
    expect((await c.act("held", "force", { event: "go" })).accepted).toBe(true);
    await until(
      () => JSON.stringify(rootPath(c)) === JSON.stringify(["Steps", "Main", "Inner", "A"]),
      "the forced event",
    );
    expect(await c.act("held", "force", {})).toMatchObject({ accepted: false });
    // restart from here
    const restarted = await c.act("toolbar", "restart", { runId: "r2" });
    expect(restarted, JSON.stringify(restarted)).toMatchObject({ accepted: true });
    expect((await api.run(alice, "r2")).alternativeOf?.run).toBe("r1");
    // the toolbar names the alternative, so the page opens it as it opens a started run
    await until(() => c.model("toolbar").started === "r2", "the alternative named");
    // the window
    expect((await c.act("history", "window", { limit: 1 })).accepted).toBe(true);
    await until(() => c.model("history").entries.length === 1, "a window of one entry");
    expect(c.model("history").window).toEqual({ limit: 1 });
    c.close();
  });

  it("cancel and terminate a live run; refused on a finished one", async () => {
    const { api, views } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1", paused: true });
    await api.start(alice, { process: "Steps", runId: "r2", paused: true });
    const c1 = await connect(views, { run: "r1" });
    expect((await c1.act("toolbar", "cancel")).accepted).toBe(true);
    await until(async () => (await api.run(alice, "r1")).status === "cancelled", "r1 cancelled");
    await until(() => c1.model("toolbar").context.live === false, "r1 read-only");
    expect(await c1.act("toolbar", "terminate")).toMatchObject({ accepted: false });
    const c2 = await connect(views, { run: "r2" });
    expect((await c2.act("toolbar", "terminate")).accepted).toBe(true);
    await until(async () => (await api.run(alice, "r2")).status === "terminated", "r2 terminated");
    c1.close();
    c2.close();
  });

  it("a definition names its parameters, and starts with the ones given", async () => {
    const files = stepsLibrary();
    const manifest = JSON.parse(files["Steps/process.json"]);
    const parameters = {
      type: "object",
      properties: { who: { type: "string", title: "Who" } },
      required: ["who"],
    };
    files["Steps/process.json"] = JSON.stringify({ ...manifest, parameters });
    const { api, views } = await setup(files);
    const c = await connect(views, { process: "Steps" });
    expect(c.model("toolbar").parameters).toEqual(parameters);
    const started = await c.act("toolbar", "start", { paused: true, parameters: { who: "Ada" } });
    expect(started, JSON.stringify(started)).toMatchObject({ accepted: true });
    await until(() => typeof c.model("toolbar").started === "string", "the run");
    expect((await api.run(alice, c.model("toolbar").started as string)).live).toBe(true);
    c.close();
  });

  it("start a definition without pausing it", async () => {
    const { api, views } = await setup();
    const c = await connect(views, { process: "Steps" });
    await c.act("toolbar", "start", {});
    await until(() => typeof c.model("toolbar").started === "string", "the run");
    const run = c.model("toolbar").started as string;
    await until(
      async () => (await api.run(alice, run)).status === "completed",
      "it runs to its end",
    );
    c.close();
  });
});
