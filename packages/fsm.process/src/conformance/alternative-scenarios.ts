// Restart from here scenarios: from any point of a run's history, a debugger with `run.restore`
// creates an alternative, a run that continues from the state at that point, with the agents'
// recorded results or live agents. The original run is never changed
// (statewalker/statewalker-root#662).
import {
  type AgentCall,
  createAgents,
  recordedAdapter,
  type StandIn,
  scriptedAdapter,
} from "../agents/index.ts";
import type { JobExecutor } from "../core/index.ts";
import { type EngineApi, recordedCalls } from "../debug/index.ts";
import type { HistoryEntry, StepEntry } from "../history/index.ts";
import { paperLibrary } from "./agent-scenarios.ts";
import { alice, apiSetup, bob, grantsPolicy, until } from "./api-scenarios.ts";
import { loopLibrary } from "./breakpoint-scenarios.ts";
import { heldIn } from "./control-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { pairLibrary } from "./job-scenarios.ts";
import { check, json } from "./util.ts";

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
  until(async () => (await api.run(alice, run)).status !== "running", `the end of ${run}`);

const stepsOf = (entries: HistoryEntry[]) =>
  entries.filter((e): e is StepEntry => e.type === "step");

const encoder = new TextEncoder();

/** Paper's stand-ins, listing their calls: Review asks for rework on its first visit only. */
function paperStandIns() {
  const calls: string[] = [];
  const standIns: Record<string, StandIn> = {
    async Draft(call: AgentCall) {
      calls.push(`Draft/${call.source.visit}`);
      await call.files.write("/draft.md", [encoder.encode(`# Tides ${call.source.visit}\n`)]);
      return { outputs: { title: `Tides ${call.source.visit}` } };
    },
    Review(call: AgentCall) {
      calls.push(`Review/${call.source.visit}`);
      return { outputs: { verdict: call.source.visit === 1 ? "add a figure" : "ok" } };
    },
  };
  return { calls, standIns };
}

/**
 * Paper run to its end as `r1` with live stand-ins, its calls checked then cleared: the step that
 * entered Review's first visit, before its call, is where the Restart from here scenarios restart.
 * One scenario per kind of agents: both in one took over 3 s on OPFS under load (#481).
 */
async function paperReviewed(host: ScenarioHost) {
  const live = paperStandIns();
  const { api, bundles } = await apiSetup(host, paperLibrary(), undefined, {
    agents: (history) =>
      createAgents({
        adapters: {
          scripted: scriptedAdapter({ standIns: live.standIns }),
          recorded: recordedAdapter(recordedCalls(history)),
        },
        default: "scripted",
      }),
  });
  await api.publish(alice, bundles);
  await api.start(alice, { process: "Paper", runId: "r1", parameters: { topic: "tides" } });
  await ended(api, "r1");
  check(
    json(live.calls) === json(["Draft/1", "Review/1", "Draft/2", "Review/2"]),
    `the original's calls: ${json(live.calls)}`,
  );
  const entries = (await api.history(alice, "r1")).entries;
  const review = stepsOf(entries).find((s) => s.visits.Review === 1) as StepEntry;
  live.calls.length = 0;
  return { api, live, review };
}

export const alternativeScenarios: Scenario[] = [
  {
    name: "Restart from here: an alternative continues from a step; the original is unchanged",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, loopLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1" });
      await ended(api, "r1");
      const original = await api.history(alice, "r1");
      const info = await api.run(alice, "r1");
      const steps = stepsOf(original.entries);
      const at = steps[1].stamp; // n is 1, Count's second visit begins
      const alt = await api.restartFrom(alice, "r1", { at, runId: "r1-alt" });
      check(
        alt.run === "r1-alt" &&
          json(alt.alternativeOf) === json({ run: "r1", stamp: at }) &&
          alt.owner.id === "alice",
        `the alternative names where it branched: ${json(alt)}`,
      );
      await ended(api, "r1-alt");
      const [root] = await api.instances(alice, "r1-alt");
      check(
        (await api.run(alice, "r1-alt")).status === "completed" && root.variables.n === 3,
        `the alternative counted on from 1 to 3: ${json(root)}`,
      );
      // The alternative's history: the original's up to the branch point, then its own.
      const own = (await api.history(alice, "r1-alt")).entries;
      const upTo = original.entries.filter((e) => e.stamp <= at);
      check(
        json(own.slice(0, upTo.length)) === json(upTo) &&
          own.length > upTo.length &&
          own.slice(upTo.length).every((e) => e.stamp > at),
        `the alternative's history: ${json(own.map((e) => [e.stamp, e.type]))}`,
      );
      // The original is unchanged.
      check(
        json(await api.history(alice, "r1")) === json(original) &&
          json(await api.run(alice, "r1")) === json(info),
        "the original run is unchanged",
      );
      // A cursor inside the alternative before its branch point reads the original's state.
      const session = await api.attach(alice, "r1-alt", { cursor: steps[0].stamp });
      check(
        session.instances[0].variables.n === undefined,
        `before the branch point: ${json(session)}`,
      );
      const runs = (await api.runs(alice)).map((r) => r.run);
      check(json(runs) === json(["r1", "r1-alt"]), `both runs are listed: ${json(runs)}`);
      await refused(api.restartFrom(alice, "r1", { at, runId: "r1-alt" }), "RunIdError");
      // Two restarts with one id at once: one makes it, the other is refused before it writes.
      const both = await Promise.allSettled([
        api.restartFrom(alice, "r1", { at, runId: "twice" }),
        api.restartFrom(alice, "r1", { at, runId: "twice" }),
      ]);
      check(
        both.filter((r) => r.status === "fulfilled").length === 1 &&
          both.some((r) => r.status === "rejected" && (r.reason as Error).name === "RunIdError"),
        `one of two parallel restarts is refused: ${json(both.map((r) => r.status))}`,
      );
      await ended(api, "twice");
      const twice = await api.run(alice, "twice");
      check(twice.status === "completed", `the one made runs to its end: ${json(twice)}`);
    },
  },
  {
    name: "Restart from here: a point inside a step's work branches from that step",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, paperLibrary(), undefined, {
        agents: (history) =>
          createAgents({
            adapters: {
              scripted: scriptedAdapter({ standIns: paperStandIns().standIns }),
              recorded: recordedAdapter(recordedCalls(history)),
            },
            default: "scripted",
          }),
      });
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Paper", runId: "r1", parameters: { topic: "tides" } });
      await ended(api, "r1");
      const entries = (await api.history(alice, "r1")).entries;
      const write = entries.find((e) => e.type === "write") as HistoryEntry;
      const step = stepsOf(entries)
        .filter((s) => s.stamp < write.stamp)
        .pop() as StepEntry;
      const alt = await api.restartFrom(alice, "r1", { at: write.stamp, runId: "r2" });
      check(
        json(alt.alternativeOf) === json({ run: "r1", stamp: step.stamp }),
        `the branch point is the step before the write: ${json({ alt, step })}`,
      );
      await ended(api, "r2");
      check((await api.run(alice, "r2")).status === "completed", "the alternative ends");
    },
  },
  {
    name: "Restart from here: with recorded agents nothing is called",
    replay: false,
    // Not in the replay mode: it counts the calls of the host's agents, which the reloads (in
    // their copies) call too.
    async run(host) {
      const { api, live, review } = await paperReviewed(host);
      await api.restartFrom(alice, "r1", { at: review.stamp, runId: "recorded" });
      await ended(api, "recorded");
      const [replayed] = await api.instances(alice, "recorded");
      check(
        live.calls.length === 0 &&
          (await api.run(alice, "recorded")).status === "completed" &&
          replayed.variables.verdict === "ok" &&
          replayed.variables.title === "Tides 2" &&
          (await api.readFile(alice, "recorded", "root", "draft.md")) === "# Tides 2\n",
        `recorded: the original's results, no call: ${json({ calls: live.calls, replayed })}`,
      );
      const recordedEntries = (await api.history(alice, "recorded")).entries.filter(
        (e) => e.stamp > review.stamp && e.type === "agent",
      );
      check(
        recordedEntries.length === 3 &&
          recordedEntries.every((e) => e.type === "agent" && e.adapter === "recorded"),
        `each replayed call is recorded as the recorded adapter's: ${json(recordedEntries)}`,
      );
    },
  },
  {
    name: "Restart from here: with live agents, the agents are called again",
    replay: false,
    // Not in the replay mode: it counts the calls of the host's agents (see above).
    async run(host) {
      const { api, live, review } = await paperReviewed(host);
      await api.restartFrom(alice, "r1", { at: review.stamp, runId: "live", agents: "live" });
      await ended(api, "live");
      const [called] = await api.instances(alice, "live");
      check(
        json(live.calls) === json(["Review/1", "Draft/2", "Review/2"]) &&
          called.variables.verdict === "ok",
        `live: the agents are called again: ${json({ calls: live.calls, called })}`,
      );
    },
  },
  {
    name: "Restart from here: it needs run.restore, and a refusal is audited",
    replay: true,
    async run(host) {
      const { api, bundles, audit } = await apiSetup(
        host,
        loopLibrary(),
        grantsPolicy({ alice: ["*"], bob: ["run.read", "run.debug", "process.start"] }),
      );
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1" });
      await ended(api, "r1");
      const [step0] = stepsOf((await api.history(alice, "r1")).entries);
      await refused(api.restartFrom(bob, "r1", { at: step0.stamp }), "AccessDeniedError");
      check(
        audit.refused.some((r) => r.actor.id === "bob" && r.act === "run.restore"),
        `the refusal is audited: ${json(audit.refused)}`,
      );
      await refused(api.restartFrom(alice, "r1", { at: "nope" }), "RangeError");
      check((await api.runs(alice)).length === 1, "no alternative was made");
    },
  },
  {
    name: "Restart from here: an alternative started paused waits for a debugger",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(
        host,
        loopLibrary(),
        grantsPolicy({ alice: ["*"], bob: ["run.read", "run.debug", "run.restore"] }),
      );
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1" });
      await ended(api, "r1");
      const [step0] = stepsOf((await api.history(alice, "r1")).entries);
      // Paused needs run.control too.
      await refused(
        api.restartFrom(bob, "r1", { at: step0.stamp, runId: "r2", paused: true }),
        "AccessDeniedError",
      );
      await api.restartFrom(alice, "r1", { at: step0.stamp, runId: "r2", paused: true });
      const held = await heldIn(api, alice, "r2");
      const after = (await api.history(alice, "r2")).entries.filter(
        (e) => e.stamp > step0.stamp && e.type === "step",
      );
      check(
        held.status === "paused" && after.length === 0,
        `nothing committed before the debugger: ${json({ held, after })}`,
      );
      await api.step(alice, "r2");
      await heldIn(api, alice, "r2");
      await api.continue(alice, "r2");
      await ended(api, "r2");
      const [root] = await api.instances(alice, "r2");
      check(root.variables.n === 3, `then it runs on: ${json(root)}`);
    },
  },
  {
    name: "Restart from here: the jobs of a kind are copied when asked, or run again",
    replay: true,
    async run(host) {
      // Each call's outcome is new: an alternative's outcome equals the original's only when copied.
      const calls: string[] = [];
      let sent = 0;
      const notify: JobExecutor = {
        async run(record) {
          calls.push((record.input as { to: string }).to);
          return `msg-${(record.input as { to: string }).to}-${++sent}`;
        },
      };
      const { api, bundles } = await apiSetup(host, pairLibrary(), undefined, {
        jobs: { notify },
      });
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Pair", runId: "r1" });
      await ended(api, "r1");
      const variables = async (run: string) => {
        const [root] = await api.instances(alice, run);
        return { First: root.variables.First, Second: root.variables.Second };
      };
      const original = await variables("r1");
      // From First's entry: n1 is under way at the point, n2 is not requested yet.
      const entered = stepsOf((await api.history(alice, "r1")).entries).find(
        (e) => e.event === "",
      ) as StepEntry;
      calls.length = 0;
      await api.restartFrom(alice, "r1", {
        at: entered.stamp,
        runId: "copied",
        jobs: { notify: "recorded" },
      });
      await ended(api, "copied");
      const copied = await variables("copied");
      check(json(copied) === json(original), `copied: ${json({ copied, original })}`);
      // The replay mode reloads copies of the runs, which may run the jobs there.
      if (!host.replay) check(calls.length === 0, `copied: nothing is sent: ${json(calls)}`);
      calls.length = 0;
      await api.restartFrom(alice, "r1", { at: entered.stamp, runId: "live" });
      await ended(api, "live");
      const live = await variables("live");
      check(
        live.First !== original.First && live.Second !== original.Second,
        `live (the default): both run again: ${json({ live, original })}`,
      );
      if (!host.replay) check(json(calls) === json(["ann", "bob"]), `live: ${json(calls)}`);
      // A policy that is not one: refused before anything is made.
      for (const jobs of [{ notify: "sometimes" }, "recorded", ["recorded"], null]) {
        await refused(
          api.restartFrom(alice, "r1", {
            at: entered.stamp,
            runId: "bad",
            jobs: jobs as unknown as Record<string, "recorded">,
          }),
          "RangeError",
        );
      }
      check((await api.runs(alice)).length === 3, "no alternative was made of a bad policy");
    },
  },
];
