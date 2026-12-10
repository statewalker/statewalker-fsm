// Debug state scenarios: a debugger's Run control (paused state, why it stopped, breakpoints) and
// its Debug sessions (cursor, focus, picked state, watches, window) are kept in the run store,
// beside the run and never in its history, and come back when a debugger attaches again, also
// on another host after the first one stopped (statewalker/statewalker-fsm#118, point 1).
import { type AccessPolicy, RunLockedError } from "../core/index.ts";
import { type EngineApi, resumeRunning } from "../debug/index.ts";
import { type ApiSetup, alice, apiSetup, bob, grantsPolicy, until } from "./api-scenarios.ts";
import { heldIn, stepsLibrary } from "./control-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { check, json } from "./util.ts";

const policy: AccessPolicy = grantsPolicy({ alice: ["*"], bob: ["run.read", "run.debug"] });

/** The run `r1` of Steps, started paused on a first host, its first proposal held. */
async function pausedRun(host: ScenarioHost): Promise<ApiSetup> {
  const first = await apiSetup(host, stepsLibrary(), policy);
  await first.api.publish(alice, first.bundles);
  await first.api.start(alice, { process: "Steps", runId: "r1", paused: true });
  await heldIn(first.api, alice, "r1");
  return first;
}

/** A second host over the first one's run store: the first stops advancing (it stays held). */
async function nextHost(host: ScenarioHost, first: ApiSetup): Promise<ApiSetup> {
  await first.history.settled("r1");
  return apiSetup(host, stepsLibrary(), policy, { runStore: first.runStore });
}

/** Waits until the run stops at the breakpoint `id`. */
async function stoppedAt(api: EngineApi, id: string) {
  await until(async () => {
    const state = await api.control(alice, "r1");
    return state.status === "paused" && state.stopped?.breakpoint === id;
  }, `a stop at breakpoint ${id}`);
}

const ended = (api: EngineApi) =>
  until(async () => (await api.run(alice, "r1")).status === "completed", "the end");

/** Every path under a folder of the store. */
async function pathsUnder(setup: ApiSetup, folder: string): Promise<string[]> {
  const { files } = setup.runStore;
  if (!(await files.exists(folder))) return [];
  const out: string[] = [];
  for await (const e of files.list(folder, { recursive: true })) {
    if (e.kind === "file") out.push(e.path);
  }
  return out.sort();
}

export const debugStateScenarios: Scenario[] = [
  {
    name: "Debug state: breakpoints, the paused state and a Debug session survive a host restart",
    replay: true,
    async run(host) {
      const first = await pausedRun(host);
      await first.api.setBreakpoints(alice, "r1", [
        { id: "atB", kind: "state", state: "B" },
        { id: "fin2", kind: "event", event: "fin", hitCondition: "== 2", condition: "true" },
      ]);
      await first.api.step(alice, "r1");
      await heldIn(first.api, alice, "r1");
      const stamp = (await first.api.history(alice, "r1")).entries[1].stamp;
      const attached = await first.api.attach(alice, "r1", {
        cursor: stamp,
        focus: "root",
        picked: { instance: "root", state: "Prep" },
        watches: ["state", "path.size()"],
        window: { follow: true, limit: 5 },
      });
      const before = await first.api.control(alice, "r1");
      check(
        before.status === "paused" && before.stopped?.reason === "step",
        `paused after a step: ${json(before)}`,
      );

      const second = await nextHost(host, first);
      // Without `paused`, open follows the stored state: the debugger had paused the run.
      const opened = await second.api.open(alice, "r1");
      check(opened.live, `opened: ${json(opened)}`);
      await second.history.settled("r1");
      const after = await second.api.control(alice, "r1");
      check(
        after.status === "paused" &&
          json(after.stopped) === json(before.stopped) &&
          json(after.breakpoints) === json(before.breakpoints),
        `Run control as it was: ${json({ before, after })}`,
      );
      const again = await second.api.attach(alice, "r1");
      check(
        again.id === attached.id &&
          again.cursor === stamp &&
          again.focus === "root" &&
          json(again.picked) === json({ instance: "root", state: "Prep" }) &&
          json(again.watches.map((w) => w.expression)) === json(["state", "path.size()"]) &&
          json(again.window) === json({ follow: true, limit: 5 }),
        `the Debug session as it was: ${json({ attached, again })}`,
      );
      // Another debugger does not get alice's session.
      const bobs = await second.api.attach(bob, "r1");
      check(
        bobs.id !== attached.id && bobs.cursor === undefined && bobs.focus === undefined,
        `bob's own session: ${json(bobs)}`,
      );
      // The breakpoints are armed: continuing stops on entering B.
      await second.api.continue(alice, "r1");
      await stoppedAt(second.api, "atB");
      await second.api.continue(alice, "r1");
      await ended(second.api);
    },
  },
  {
    name: "Debug state: open with paused false continues a paused run, its breakpoints armed",
    replay: true,
    async run(host) {
      const first = await pausedRun(host);
      await first.api.setBreakpoints(alice, "r1", [{ id: "atB", kind: "state", state: "B" }]);
      const second = await nextHost(host, first);
      await second.api.open(alice, "r1", { paused: false });
      await stoppedAt(second.api, "atB");
      const state = await second.api.control(alice, "r1");
      check(
        state.breakpoints.length === 1 && state.breakpoints[0].hits === 1,
        `one hit of atB: ${json(state.breakpoints)}`,
      );
      await second.api.continue(alice, "r1");
      await ended(second.api);
    },
  },
  {
    name: "Debug state: a run a debugger let run opens running, its breakpoints armed",
    replay: true,
    async run(host) {
      const first = await pausedRun(host);
      await first.api.setBreakpoints(alice, "r1", [{ id: "atB", kind: "state", state: "B" }]);
      await first.api.continue(alice, "r1");
      await stoppedAt(first.api, "atB");
      await first.api.setBreakpoints(alice, "r1", [
        { id: "atFinal", kind: "state", state: "Final" },
      ]);
      await first.api.continue(alice, "r1");
      // The first host stops while the run runs: it is held where it was, its control says running.
      first.engine.handle("r1")?.control.hold();
      const second = await nextHost(host, first);
      await second.api.open(alice, "r1");
      await stoppedAt(second.api, "atFinal");
      await second.api.continue(alice, "r1");
      await ended(second.api);
    },
  },
  {
    name: "Debug state: a run stopped at an event breakpoint goes on past it on another host",
    replay: true,
    async run(host) {
      const first = await pausedRun(host);
      await first.api.setBreakpoints(alice, "r1", [{ id: "onA", kind: "event", event: "a" }]);
      await first.api.continue(alice, "r1");
      await stoppedAt(first.api, "onA");
      const second = await nextHost(host, first);
      // Its held proposal is proposed again: it passes the breakpoint once, as it would have.
      await second.api.open(alice, "r1", { paused: false });
      await ended(second.api);
      const third = await pausedRun(host);
      await third.api.setBreakpoints(alice, "r1", [{ id: "onA", kind: "event", event: "a" }]);
      await third.api.continue(alice, "r1");
      await stoppedAt(third.api, "onA");
      const fourth = await nextHost(host, third);
      await fourth.api.open(alice, "r1");
      await fourth.history.settled("r1");
      const state = await fourth.api.continue(alice, "r1");
      check(state.breakpoints[0].hits === 1, `one hit of onA: ${json(state.breakpoints)}`);
      await ended(fourth.api);
    },
  },
  {
    name: "Debug state: kept beside the run, in the run store, never in its history",
    replay: true,
    async run(host) {
      const first = await pausedRun(host);
      const repository = await pathsUnder(first, "/runs/r1");
      const entries = (await first.api.history(alice, "r1")).entries.length;
      await first.api.setBreakpoints(alice, "r1", [{ id: "atB", kind: "state", state: "B" }]);
      const session = await first.api.attach(alice, "r1", { watches: ["state"] });
      await first.api.updateSession(alice, session.id, { focus: "root" });
      check(
        json(await pathsUnder(first, "/runs/r1")) === json(repository),
        "the run repository is unchanged",
      );
      check(
        (await first.api.history(alice, "r1")).entries.length === entries,
        "no history entry is written",
      );
      const stored = await pathsUnder(first, "/debug/runs/r1");
      check(
        json(stored) ===
          json(["/debug/runs/r1/control.json", `/debug/runs/r1/sessions/${session.id}.json`]),
        `the debug state's files: ${json(stored)}`,
      );
      await first.api.setBreakpoints(alice, "r1", []);
      await first.api.continue(alice, "r1");
      await ended(first.api);
    },
  },
  {
    name: "Debug state: each attach restores one of the actor's stored sessions, then a new one",
    replay: true,
    async run(host) {
      const first = await pausedRun(host);
      const one = await first.api.attach(alice, "r1", { focus: "root" });
      const two = await first.api.attach(alice, "r1", { watches: ["state"] });
      // Detached, a session's settings stay for the next attach.
      await first.api.detach(alice, two.id);
      const back = await first.api.attach(alice, "r1");
      check(
        back.id === two.id && json(back.watches.map((w) => w.expression)) === json(["state"]),
        `the detached session comes back: ${json(back)}`,
      );
      const second = await nextHost(host, first);
      await second.api.open(alice, "r1");
      // The most recently used first, with the changes of the attach on top.
      const a = await second.api.attach(alice, "r1", { focus: "root" });
      const b = await second.api.attach(alice, "r1");
      const c = await second.api.attach(alice, "r1");
      check(
        a.id === two.id &&
          a.focus === "root" &&
          json(a.watches.map((w) => w.expression)) === json(["state"]) &&
          b.id === one.id &&
          b.focus === "root" &&
          c.id !== one.id &&
          c.id !== two.id,
        `restored, then new: ${json({ a, b, c })}`,
      );
      // A restored session is its owner's alone.
      let refused = "";
      await second.api.session(bob, one.id).catch((e: Error) => {
        refused = e.name;
      });
      check(refused === "UnknownSessionError", `bob cannot read alice's session: ${refused}`);
      await second.api.continue(alice, "r1");
      await ended(second.api);
    },
  },
  {
    name: "Host start: resumeRunning opens every running run it does not advance, skipping locked ones",
    replay: true,
    async run(host) {
      const first = await pausedRun(host);
      await first.api.start(alice, { process: "Steps", runId: "r2", paused: true });
      await heldIn(first.api, alice, "r2");
      await first.api.start(alice, { process: "Steps", runId: "r3" });
      await until(async () => (await first.api.run(alice, "r3")).status === "completed", "r3");
      await first.history.settled("r2");
      await first.history.settled("r3");
      // The next host: another holder keeps r2's lease.
      const second = await apiSetup(host, stepsLibrary(), policy, {
        runStore: first.runStore,
        resume:
          (history) =>
          async (_actor, run, { paused, prepare }) => {
            if (run === "r2") throw new RunLockedError(run);
            await prepare();
            return history.resume(run, { paused: paused === true });
          },
      });
      const resumed = await resumeRunning(second.api, alice);
      check(
        json(resumed) === json({ opened: ["r1"], locked: ["r2"], failed: [] }),
        `r1 opened, r2 locked, r3 ended: ${json(resumed)}`,
      );
      const r1 = await second.api.run(alice, "r1");
      const r2 = await second.api.run(alice, "r2");
      check(r1.live && !r2.live, `r1 is advanced here, r2 is not: ${json({ r1, r2 })}`);
      // Opened as the debugger left it: paused.
      await heldIn(second.api, alice, "r1");
      // Again: r1 is already advanced here, r2 still locked.
      const again = await resumeRunning(second.api, alice);
      check(
        json(again) === json({ opened: [], locked: ["r2"], failed: [] }),
        `nothing more to open: ${json(again)}`,
      );
      await second.api.continue(alice, "r1");
      await until(async () => (await second.api.run(alice, "r1")).status === "completed", "r1");
    },
  },
];
