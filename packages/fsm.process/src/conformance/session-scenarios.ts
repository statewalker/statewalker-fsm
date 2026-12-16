// Debug session scenarios: each debugger has its own Debug session on a run (cursor, focus, picked
// state, watches, history window), never shown to other debuggers. Moving the cursor restores the
// run at it, read-only, and fires nothing; History gives the entries in the window, Timeline the
// visits and their durations (statewalker/statewalker-root#662).
import { connectEngineApi, serveEngineApi } from "../adapters/wire/index.ts";
import type { Actor } from "../core/index.ts";
import type { DebugSessionView, EngineApi } from "../debug/index.ts";
import type { StepEntry } from "../history/index.ts";
import { alice, apiSetup, bob, grantsPolicy, until } from "./api-scenarios.ts";
import { loopLibrary } from "./breakpoint-scenarios.ts";
import { heldIn, stepsLibrary } from "./control-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

const carol: Actor = { kind: "person", id: "carol" };

async function refused(promise: Promise<unknown>, name: string) {
  try {
    await promise;
  } catch (error) {
    check((error as Error).name === name, `expected ${name}, got ${error}`);
    return;
  }
  check(false, `expected ${name}, but it was accepted`);
}

const ended = (api: EngineApi, run: string) =>
  until(async () => (await api.run(alice, run)).status !== "running", "the end");

/** The step entries of a run, in order. */
async function stepsOf(api: EngineApi, run: string): Promise<StepEntry[]> {
  const { entries } = await api.history(alice, run);
  return entries.filter((e): e is StepEntry => e.type === "step");
}

const rootOf = (view: DebugSessionView) => view.instances.find((i) => i.instance === "root");

/** Lets the engine run a few macrotask turns. */
const settle = async () => {
  for (let i = 0; i < 20; i++) await new Promise((resolve) => setTimeout(resolve, 0));
};

export const sessionScenarios: Scenario[] = [
  {
    name: "Debug session: moving the cursor restores the run at it, read-only",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, loopLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1" });
      await ended(api, "r1");
      const before = await api.history(alice, "r1");
      const info = await api.run(alice, "r1");
      const session = await api.attach(alice, "r1");
      check(
        session.cursor === undefined &&
          session.stamp === before.entries[before.entries.length - 1].stamp &&
          rootOf(session)?.status === "completed" &&
          rootOf(session)?.variables.n === 3,
        `without a cursor, the session sees the run's end: ${json(session)}`,
      );
      // The step that proposed `again` after n became 1: the run as it was then.
      const steps = await stepsOf(api, "r1");
      const first = steps.find((s) => s.event === "again") as StepEntry;
      const moved = await api.updateSession(alice, session.id, { cursor: first.stamp });
      const root = rootOf(moved);
      check(
        moved.cursor === first.stamp &&
          moved.stamp === first.stamp &&
          root?.status === "running" &&
          json(root.machine.path) === json(["Loop", "Count"]) &&
          root.variables.n === 1 &&
          root.visits.Count === 2,
        `at the cursor, n is 1 and Count's second visit is active: ${json(moved)}`,
      );
      // Back to step 0: nothing counted yet.
      const back = await api.updateSession(alice, session.id, { cursor: steps[0].stamp });
      check(
        rootOf(back)?.variables.n === undefined && rootOf(back)?.visits.Count === 1,
        `at step 0, n is not set: ${json(back)}`,
      );
      const after = await api.history(alice, "r1");
      check(
        json(after) === json(before) && json(await api.run(alice, "r1")) === json(info),
        "moving the cursor changes neither the history nor the run",
      );
      // Clearing the cursor follows the run again.
      const now = await api.updateSession(alice, session.id, { cursor: null });
      check(
        now.cursor === undefined && rootOf(now)?.variables.n === 3,
        `the cursor cleared: ${json(now)}`,
      );
      await refused(api.updateSession(alice, session.id, { cursor: "not a stamp" }), "RangeError");
    },
  },
  {
    name: "Debug session: moving the cursor in a paused live run fires nothing",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, stepsLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      await api.step(alice, "r1");
      await heldIn(api, alice, "r1");
      await api.step(alice, "r1");
      const control = await heldIn(api, alice, "r1");
      const before = await api.history(alice, "r1");
      const session = await api.attach(alice, "r1");
      check(
        json(rootOf(session)?.machine.path) === json(["Steps", "Main", "Inner", "B"]),
        `live, the session sees the run as it is: ${json(session)}`,
      );
      const [step0] = await stepsOf(api, "r1");
      const moved = await api.updateSession(alice, session.id, { cursor: step0.stamp });
      check(
        json(rootOf(moved)?.machine.path) === json(["Steps", "Main", "Prep"]),
        `at step 0 Prep was active: ${json(moved)}`,
      );
      await settle();
      const after = await api.history(alice, "r1");
      const still = await api.control(alice, "r1");
      check(
        json(after.entries) === json(before.entries) &&
          still.status === "paused" &&
          json(still.held) === json(control.held),
        `nothing fired: ${json({ before: before.entries.length, after: after.entries.length, still })}`,
      );
      check(
        json((await api.instances(alice, "r1"))[0].machine.path) ===
          json(["Steps", "Main", "Inner", "B"]),
        "the live run did not move",
      );
      await api.detach(alice, session.id);
      await api.continue(alice, "r1");
      await ended(api, "r1");
    },
  },
  {
    name: "Debug session: watches in the CEL subset are evaluated at the cursor",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, loopLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1" });
      await ended(api, "r1");
      const steps = await stepsOf(api, "r1");
      const session = await api.attach(alice, "r1", {
        watches: ["variables.n", "variables.n >= 2", "state", "variables.n +"],
        cursor: steps[1].stamp,
      });
      const at1 = session.watches.map((w) => [w.expression, w.values] as const);
      const failure = at1[3][1][0].error;
      check(
        json(at1) ===
          json([
            ["variables.n", [{ instance: "root", value: 1 }]],
            ["variables.n >= 2", [{ instance: "root", value: false }]],
            ["state", [{ instance: "root", value: "Count" }]],
            ["variables.n +", [{ instance: "root", error: failure }]],
          ]) && typeof failure === "string",
        `the watches at the first "again": ${json(at1)}`,
      );
      const at2 = await api.updateSession(alice, session.id, { cursor: steps[2].stamp });
      check(
        at2.watches[0].values[0].value === 2 && at2.watches[1].values[0].value === true,
        `the watches follow the cursor: ${json(at2.watches)}`,
      );
      const replaced = await api.updateSession(alice, session.id, { watches: ["path"] });
      check(
        json(replaced.watches) ===
          json([{ expression: "path", values: [{ instance: "root", value: ["Loop", "Count"] }] }]),
        `the watches are replaced: ${json(replaced.watches)}`,
      );
    },
  },
  {
    name: "Debug session: two debuggers share Run control but keep their own sessions",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(
        host,
        stepsLibrary(),
        grantsPolicy({ alice: ["*"], bob: ["run.read", "run.debug", "run.control"] }),
      );
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      await api.step(alice, "r1");
      await heldIn(api, alice, "r1");
      const [step0] = await stepsOf(api, "r1");
      const mine = await api.attach(alice, "r1", { cursor: step0.stamp, focus: "root" });
      const theirs = await api.attach(bob, "r1", { watches: ["state"] });
      check(mine.id !== theirs.id, "each debugger gets its own session");
      check(
        json(rootOf(mine)?.machine.path) === json(["Steps", "Main", "Prep"]) &&
          json(rootOf(theirs)?.machine.path) === json(["Steps", "Main", "Inner", "A"]) &&
          theirs.cursor === undefined &&
          mine.watches.length === 0,
        `each sees the run at its own cursor: ${json({ mine, theirs })}`,
      );
      // A session is never shown to another debugger.
      await refused(api.session(bob, mine.id), "UnknownSessionError");
      await refused(api.updateSession(bob, mine.id, { cursor: null }), "UnknownSessionError");
      await refused(api.detach(bob, mine.id), "UnknownSessionError");
      check(
        (await api.session(alice, mine.id)).cursor === step0.stamp,
        "alice's cursor did not move",
      );
      // Run control is shared: bob steps, alice sees it.
      await api.step(bob, "r1");
      await heldIn(api, alice, "r1");
      const live = await api.session(alice, theirs.id).catch((e: Error) => e.name);
      check(live === "UnknownSessionError", "alice cannot read bob's session either");
      const followed = await api.session(bob, theirs.id);
      check(
        json(rootOf(followed)?.machine.path) === json(["Steps", "Main", "Inner", "B"]) &&
          followed.watches[0].values[0].value === "B",
        `bob's session follows the live run: ${json(followed)}`,
      );
      await api.detach(alice, mine.id);
      await refused(api.session(alice, mine.id), "UnknownSessionError");
      await api.continue(alice, "r1");
      await ended(api, "r1");
    },
  },
  {
    name: "Debug session: attaching needs run.debug, and a refusal is audited",
    replay: true,
    async run(host) {
      const { api, bundles, audit } = await apiSetup(
        host,
        loopLibrary(),
        grantsPolicy({ alice: ["*"], carol: ["run.read"] }),
      );
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1" });
      await ended(api, "r1");
      await refused(api.attach(carol, "r1"), "AccessDeniedError");
      check(
        audit.refused.some((r) => r.actor.id === "carol" && r.act === "run.debug"),
        `the refusal is audited: ${json(audit.refused)}`,
      );
      await refused(api.attach(alice, "nope"), "UnknownRunError");
    },
  },
  {
    name: "Debug session: focus on an instance or a process narrows what the session shows",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, loopLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1" });
      await ended(api, "r1");
      const session = await api.attach(alice, "r1", {
        focus: "process:Loop",
        picked: { instance: "root", state: "Count" },
        watches: ["instance"],
      });
      check(
        session.focus === "process:Loop" &&
          json(session.picked) === json({ instance: "root", state: "Count" }) &&
          json(session.instances.map((i) => i.instance)) === json(["root"]) &&
          json(session.watches[0].values) === json([{ instance: "root", value: "root" }]),
        `focused on the process: ${json(session)}`,
      );
      const other = await api.updateSession(alice, session.id, { focus: "process:Other" });
      check(
        other.instances.length === 0 && other.watches[0].values.length === 0,
        `no instance of Other: ${json(other)}`,
      );
      await refused(api.updateSession(alice, session.id, { focus: "../x" }), "RangeError");
    },
  },
  {
    name: "History: a session's window gives the entries after a stamp, or follows the run",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, stepsLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      const session = await api.attach(alice, "r1", { window: { follow: true, limit: 2 } });
      const first = await api.historyWindow(alice, session.id);
      const all = (await api.history(alice, "r1")).entries;
      check(
        json(first.entries) === json(all.slice(-2)) && first.next === undefined,
        `following, the window holds the last 2 entries: ${json(first)}`,
      );
      await api.step(alice, "r1");
      await heldIn(api, alice, "r1");
      const moved = await api.historyWindow(alice, session.id);
      const now = (await api.history(alice, "r1")).entries;
      check(
        now.length > all.length && json(moved.entries) === json(now.slice(-2)),
        `the window follows the run: ${json(moved)}`,
      );
      await api.updateSession(alice, session.id, { window: { since: now[0].stamp, limit: 1 } });
      const page = await api.historyWindow(alice, session.id);
      check(
        json(page.entries) === json(now.slice(1, 2)) && page.next === now[1].stamp,
        `after a stamp, 1 entry and where to read on: ${json(page)}`,
      );
      await refused(api.updateSession(alice, session.id, { window: { limit: 0 } }), "RangeError");
      await api.continue(alice, "r1");
      await ended(api, "r1");
    },
  },
  {
    name: "Timeline: visits and their durations, computed for the session's window",
    replay: true,
    async run(host) {
      const { api, bundles, clock } = await apiSetup(host, stepsLibrary());
      await api.publish(alice, bundles);
      const t0 = clock.now();
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      for (const ms of [1000, 500, 250]) {
        clock.advance(ms);
        await api.step(alice, "r1");
        await heldIn(api, alice, "r1");
      }
      const session = await api.attach(alice, "r1", { window: { limit: 1000 } });
      const timeline = await api.timeline(alice, session.id);
      const bars = timeline.visits.map((v) => [
        v.state,
        v.visit,
        v.depth,
        v.start - t0,
        v.end === undefined ? null : v.end - t0,
        v.duration ?? null,
      ]);
      check(
        json(bars) ===
          json([
            ["Steps", 1, 0, 0, null, null],
            ["Main", 1, 1, 0, null, null],
            ["Prep", 1, 2, 0, 1000, 1000],
            ["Inner", 1, 2, 1000, 1750, 750],
            ["A", 1, 3, 1000, 1500, 500],
            ["B", 1, 3, 1500, 1750, 250],
            ["Final", 1, 2, 1750, null, null],
          ]) && timeline.visits.every((v) => v.instance === "root"),
        `the visits of the paused run: ${json(timeline)}`,
      );
      // A window of the last two entries: only the visits it overlaps.
      await api.updateSession(alice, session.id, { window: { follow: true, limit: 1 } });
      const narrow = await api.timeline(alice, session.id);
      check(
        json(narrow.visits.map((v) => v.state)) === json(["Steps", "Main", "Final"]),
        `the visits the last entry's moment overlaps: ${json(narrow)}`,
      );
      await api.continue(alice, "r1");
      await ended(api, "r1");
      await api.updateSession(alice, session.id, { window: { limit: 1000 } });
      const done = await api.timeline(alice, session.id);
      check(
        done.visits.length === 7 && done.visits.every((v) => v.end !== undefined),
        `once the run ended, every visit has ended: ${json(done)}`,
      );
    },
  },
  {
    name: "Debug session over webrun-rpc: each connection's actor has its own sessions",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["run.read", "run.debug"] });
      const { api, bundles } = await apiSetup(host, loopLibrary(), policy);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1" });
      await ended(api, "r1");
      const connect = (actor: Actor) => {
        const { port1, port2 } = new MessageChannel();
        const stop = serveEngineApi(port2, api, actor);
        return {
          client: connectEngineApi(port1),
          close: () => {
            stop();
            port1.close();
            port2.close();
          },
        };
      };
      const asAlice = connect(alice);
      const asBob = connect(bob);
      try {
        const steps = await stepsOf(api, "r1");
        const mine = await asAlice.client.attach("r1", {
          cursor: steps[1].stamp,
          watches: ["variables.n"],
        });
        check(mine.watches[0].values[0].value === 1, `alice's watch: ${json(mine.watches)}`);
        await refused(asBob.client.session(mine.id), "UnknownSessionError");
        const page = await asAlice.client.historyWindow(mine.id);
        const timeline = await asAlice.client.timeline(mine.id);
        check(
          page.entries.length > 0 && timeline.visits.some((v) => v.state === "Count"),
          `the window and the timeline cross the wire: ${json({ page, timeline })}`,
        );
        await refused(asBob.client.restartFrom("r1", { at: steps[1].stamp }), "AccessDeniedError");
        const alt = await asAlice.client.restartFrom("r1", { at: steps[1].stamp, runId: "r2" });
        check(alt.alternativeOf?.run === "r1", `restarted over the wire: ${json(alt)}`);
        await ended(api, "r2");
        await asAlice.client.detach(mine.id);
      } finally {
        asAlice.close();
        asBob.close();
      }
    },
  },
];
