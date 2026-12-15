// The debugger's projection as plain functions over the engine API (statewalker/statewalker-root#798):
// what each panel holds for an actor and a Debug session, and what each action does, without a
// view hub, a connection or a refresh queue. The platform's fragment (statewalker-root#786) calls
// them from its own view types.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { alice, apiSetup, grantsPolicy } from "../../src/conformance/api-scenarios.ts";
import { heldIn, stepsLibrary } from "../../src/conformance/control-scenarios.ts";
import { filesRunStore } from "../../src/core/index.ts";
import {
  applyDebuggerEffect,
  type DebuggerShared,
  debuggerAction,
  readDebugger,
  readTimeline,
} from "../../src/debug/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

async function setup() {
  const s = await apiSetup(
    { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) },
    stepsLibrary(),
    grantsPolicy({ alice: ["*"] }),
  );
  await s.api.publish(alice, s.bundles);
  return s;
}

const newShared = (): DebuggerShared => ({ expanded: new Map(), results: [], started: null });

describe("the debugger's projection", () => {
  it("reads every panel of a live run, and its timeline apart", async () => {
    const { api } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1", paused: true });
    await heldIn(api, alice, "r1");
    const as = api.as(alice);
    const session = (await as.attach("r1")).id;
    const read = await readDebugger(as, { run: "r1" }, session, newShared(), { groupPage: 100 });
    expect(read.live).toBe(true);
    expect(read.context).toMatchObject({
      mode: "live",
      process: "Steps",
      run: "r1",
      session,
      live: true,
    });
    expect(read.models.toolbar?.control?.status).toBe("paused");
    expect(read.models.held?.held.map((h) => h.instance)).toEqual(["root"]);
    expect(read.models.chart?.instances.find((i) => i.instance === "root")?.path).toEqual([
      "Steps",
      "Main",
      "Prep",
    ]);
    expect(Object.keys(read.models.chart?.charts ?? {})).toHaveLength(1);
    expect(read.models.tree?.tree).toMatchObject({ instance: "root", process: "Steps" });
    expect(read.models.data?.instance).toMatchObject({ instance: "root", process: "Steps" });
    expect(read.models.history?.entries.length).toBeGreaterThan(0);
    expect(read.models.timeline).toBeUndefined();
    const { timeline } = await readTimeline(as, session, { maxTracks: 50 });
    expect(timeline.visits.map((v) => v.state)).toContain("Prep");
  });

  it("reads a definition without a run: its chart and parameters, and Start only", async () => {
    const { api } = await setup();
    const as = api.as(alice);
    const read = await readDebugger(as, { process: "Steps" }, undefined, newShared(), {
      groupPage: 100,
    });
    expect(read.context).toMatchObject({ mode: "definition", process: "Steps", live: false });
    expect(read.models.chart?.instances).toEqual([]);
    expect(Object.values(read.models.chart?.charts ?? {})).toHaveLength(1);
    const place = { target: { process: "Steps" }, live: false };
    await expect(debuggerAction(as, place, "toolbar", "step", {})).rejects.toThrow(/no run/);
    const effect = await debuggerAction(as, place, "toolbar", "start", { value: { paused: true } });
    expect(typeof effect.started).toBe("string");
    expect((await as.control(effect.started as string)).status).toBe("paused");
  });

  it("acts: steps at the live edge, moves the cursor behind it, sets breakpoints and watches", async () => {
    const { api } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1", paused: true });
    await heldIn(api, alice, "r1");
    const as = api.as(alice);
    const session = (await as.attach("r1")).id;
    const live = { target: { run: "r1" }, session, live: true };

    // At the live edge a step commits the held proposal: the engine moves, the session does not.
    expect(await debuggerAction(as, live, "toolbar", "step", { value: { kind: "into" } })).toEqual(
      {},
    );
    await heldIn(api, alice, "r1");
    expect((await as.instances("r1"))[0].machine.path).toEqual(["Steps", "Main", "Inner", "A"]);

    // Seek behind the edge: a session change, which the host shows to the session's connections.
    const [first] = (await as.history("r1")).entries.filter((e) => e.type === "step");
    expect(
      await debuggerAction(as, live, "history", "seek", { value: { stamp: first.stamp } }),
    ).toEqual({ session: true });
    expect((await as.session(session)).cursor).toBe(first.stamp);
    await expect(
      debuggerAction(as, live, "history", "seek", { value: { stamp: "not-a-stamp" } }),
    ).rejects.toThrow(RangeError);

    await debuggerAction(as, live, "breakpoints", "set", {
      value: { breakpoints: [{ kind: "state", state: "B" }] },
    });
    expect((await as.control("r1")).breakpoints[0]).toMatchObject({ kind: "state", state: "B" });
    await debuggerAction(as, live, "watches", "set", { value: { watches: ["state"] } });
    expect((await as.session(session)).watches.map((w) => w.expression)).toEqual(["state"]);

    // A finished (or not live) run refuses Run control's acts.
    const recorded = { ...live, live: false };
    await expect(debuggerAction(as, recorded, "toolbar", "pause", {})).rejects.toThrow(/not live/);
    await expect(
      debuggerAction(as, recorded, "breakpoints", "set", { value: { breakpoints: [] } }),
    ).rejects.toThrow(/not live/);
  });

  it("keeps the host's share of a session (expanded groups, console results) as effects", async () => {
    const { api } = await setup();
    await api.start(alice, { process: "Steps", runId: "r1", paused: true });
    await heldIn(api, alice, "r1");
    const as = api.as(alice);
    const session = (await as.attach("r1")).id;
    const place = { target: { run: "r1" }, session, live: true };
    const shared = newShared();

    const expand = await debuggerAction(as, place, "tree", "expand", {
      value: { group: "g", after: "x" },
    });
    expect(applyDebuggerEffect(shared, expand)).toBe(true);
    expect([...shared.expanded]).toEqual([["g", "x"]]);
    applyDebuggerEffect(
      shared,
      await debuggerAction(as, place, "tree", "collapse", {
        value: { group: "g" },
      }),
    );
    expect(shared.expanded.size).toBe(0);

    const query = await debuggerAction(as, place, "console", "query", {
      value: { expression: "size(path)" },
    });
    expect(query.result).toMatchObject({
      expression: "size(path)",
      values: [{ instance: "root", value: 3 }],
    });
    applyDebuggerEffect(shared, query);
    applyDebuggerEffect(
      shared,
      await debuggerAction(as, place, "console", "query", { value: { expression: "path[" } }),
    );
    expect(shared.results).toHaveLength(2);
    expect(shared.results[1].error).toBeTruthy();
    applyDebuggerEffect(shared, await debuggerAction(as, place, "console", "clear", {}));
    expect(shared.results).toEqual([]);

    await expect(debuggerAction(as, place, "data", "nothing", {})).rejects.toThrow(RangeError);
  });
});
