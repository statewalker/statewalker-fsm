// Breakpoint scenarios: the five kinds (state entry, event, spawn, data-key change, failed step
// check), scoped by process name, with CEL-subset conditions and hit counts. A breakpoint on an
// event stops before the event commits (its proposal is held); the others stop right after the
// step, write or spawn they watch (statewalker/statewalker-root#661).
import type { EngineApi } from "../debug/index.ts";
import { alice, apiSetup, bob, grantsPolicy, until } from "./api-scenarios.ts";
import { chartLibrary, heldIn, stepsLibrary } from "./control-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

/** The import of the trigger helpers, as a trigger file starts. */
const OBSERVE = `import { observe } from "@statewalker/fsm-process.core/triggers";\n`;

/**
 * `Loop`: `Count` adds one to `n` (assigned with its event) and proposes `again` (with facts `{n}`)
 * until `n` is 3, then `done`.
 */
export function loopLibrary() {
  return chartLibrary(
    "Loop",
    {
      transitions: [
        ["", "*", "Count"],
        ["Count", "again", "Count"],
        ["Count", "done", ""],
      ],
      states: [
        {
          key: "Count",
          outputs: { variables: [{ name: "n", description: "The count." }] },
          events: { again: "Once more.", done: "Counted to 3." },
        },
      ],
    },
    {
      "triggers/count.ts": [
        `import { observe } from "@statewalker/fsm-process.core/triggers";`,
        `export const Count = observe({ watch: ["var:n"] }, (d) => {`,
        `  const n = ((d.get("var:n") as number) ?? 0) + 1;`,
        `  return n < 3`,
        `    ? { event: "again", facts: { n }, assign: { n } }`,
        `    : { event: "done", assign: { n } };`,
        `});`,
        ``,
      ].join("\n"),
    },
  );
}

async function finish(api: EngineApi, run: string) {
  await api.setBreakpoints(alice, run, []);
  await api.continue(alice, run);
  await until(async () => (await api.run(alice, run)).status !== "running", "the end");
}

async function refused(promise: Promise<unknown>, name: string) {
  try {
    await promise;
  } catch (error) {
    check((error as Error).name === name, `expected ${name}, got ${error}`);
    return;
  }
  check(false, `expected ${name}, but it was accepted`);
}

export const breakpointScenarios: Scenario[] = [
  {
    name: "breakpoints: an event breakpoint holds the event before it commits, with a condition",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, loopLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      const set = await api.setBreakpoints(alice, "r1", [
        { id: "again2", kind: "event", event: "again", condition: "facts.n == 2" },
      ]);
      check(set.length === 1 && set[0].hits === 0, `the breakpoint is set: ${json(set)}`);
      await api.continue(alice, "r1");
      const state = await heldIn(api, alice, "r1");
      const [instance] = await api.instances(alice, "r1");
      check(
        state.stopped?.reason === "breakpoint" &&
          state.stopped.breakpoint === "again2" &&
          json(state.held.map((h) => [h.event, h.facts])) === json([["again", { n: 2 }]]) &&
          instance.visits.Count === 2 &&
          state.breakpoints[0].hits === 1,
        `stopped before the second "again": ${json({ state, visits: instance.visits })}`,
      );
      await finish(api, "r1");
    },
  },
  {
    name: "breakpoints: a state-entry breakpoint stops after the step that entered it, on its hit count",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, loopLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      await api.setBreakpoints(alice, "r1", [
        { id: "count3", kind: "state", state: "Count", hitCondition: "== 2" },
      ]);
      await api.continue(alice, "r1");
      const state = await heldIn(api, alice, "r1");
      const [instance] = await api.instances(alice, "r1");
      check(
        state.stopped?.breakpoint === "count3" &&
          instance.visits.Count === 3 &&
          // Its first entry came before the breakpoint was set.
          state.breakpoints[0].hits === 2 &&
          state.held[0]?.event === "done",
        `stopped on the third entry of Count: ${json({ state, visits: instance.visits })}`,
      );
      await finish(api, "r1");
    },
  },
  {
    name: "breakpoints: a data breakpoint stops after the key changed, with its new value",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, loopLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      await api.setBreakpoints(alice, "r1", [
        { id: "n2", kind: "data", key: "n", condition: "value == 2" },
      ]);
      await api.continue(alice, "r1");
      await until(
        async () => (await api.control(alice, "r1")).stopped?.breakpoint === "n2",
        "the data breakpoint",
      );
      // Triggers run on while a run is paused (only commits wait): Count's next visit already
      // counted to 3 and proposed `done`, which waits.
      const state = await heldIn(api, alice, "r1");
      check(
        state.breakpoints[0].hits === 1 && state.held[0]?.event === "done",
        `stopped once, on the step that set n to 2: ${json(state)}`,
      );
      await finish(api, "r1");
    },
  },
  {
    name: "breakpoints: spawn breakpoints are scoped by process name",
    replay: true,
    async run(host) {
      const files = {
        ...chartLibrary(
          "Parent",
          {
            transitions: [
              ["", "*", "Begin"],
              ["Begin", "go", "Spawn"],
              ["Spawn", "next", ""],
            ],
            states: [
              { key: "Begin", events: { go: "Begun." } },
              {
                key: "Spawn",
                spawns: ["Kid"],
                outputs: { variables: [{ name: "spawned", description: "The child ended." }] },
                events: { next: "Spawned." },
              },
            ],
          },
          {
            "triggers/begin.ts": `${OBSERVE}export const Begin = observe({ watch: [] }, () => "go");\n`,
            "handlers/main/spawn.ts": `export async function Spawn(ctx: any) {\n  ctx.spawn("kid", { process: "Kid" });\n}\n`,
            "triggers/spawn.ts": [
              `import { observe } from "@statewalker/fsm-process.core/triggers";`,
              `export const Spawn = observe({ watch: ["child:*"] }, (d) => {`,
              `  const kids = d.list("child:").map((c) => d.get("child:" + c.name));`,
              `  const ended = kids.length && kids.every((k: any) => !["waiting", "running"].includes(k.status));`,
              `  return ended ? { event: "next", assign: { spawned: true } } : undefined;`,
              `});`,
              ``,
            ].join("\n"),
          },
        ),
        ...chartLibrary(
          "Kid",
          {
            transitions: [
              ["", "*", "One"],
              ["One", "one", ""],
            ],
            states: [{ key: "One", events: { one: "One." } }],
          },
          {
            "triggers/one.ts": `${OBSERVE}export const One = observe({ watch: [] }, () => "one");\n`,
          },
        ),
      };
      const { api, bundles } = await apiSetup(host, files);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Parent", runId: "r1", paused: true });
      await api.setBreakpoints(alice, "r1", [
        { id: "elsewhere", kind: "spawn", process: "Kid" },
        { id: "kid", kind: "spawn", process: "Parent", child: "Kid" },
      ]);
      await api.continue(alice, "r1");
      await until(
        async () => (await api.control(alice, "r1")).stopped?.reason === "breakpoint",
        "the spawn breakpoint",
      );
      const state = await api.control(alice, "r1");
      check(
        state.stopped?.breakpoint === "kid" &&
          state.stopped.instance === "root" &&
          state.breakpoints.find((b) => b.id === "elsewhere")?.hits === 0,
        `stopped at the spawn, in the parent: ${json(state)}`,
      );
      await finish(api, "r1");
    },
  },
  {
    name: "breakpoints: a failed step check stops the run right after the failure",
    replay: true,
    async run(host) {
      const files = chartLibrary(
        "Bad",
        {
          transitions: [
            ["", "*", "Work"],
            ["Work", "ok", ""],
            ["Work", "failed", "Recover"],
            ["Recover", "ok", ""],
          ],
          states: [
            { key: "Work", events: { ok: "Worked." } },
            { key: "Recover", events: { ok: "Recovered." } },
          ],
        },
        {
          // "oops" is not declared: the build cannot see it, the step check at commit does.
          "triggers/work.ts": `${OBSERVE}export const Work = observe({ watch: [] }, () => ["oo", "ps"].join(""));\n`,
          "triggers/recover.ts": `${OBSERVE}export const Recover = observe({ watch: [] }, () => "ok");\n`,
        },
      );
      const { api, bundles } = await apiSetup(host, files);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Bad", runId: "r1", paused: true });
      await api.setBreakpoints(alice, "r1", [{ id: "bad", kind: "check", check: "events" }]);
      await api.continue(alice, "r1");
      const state = await heldIn(api, alice, "r1");
      const [instance] = await api.instances(alice, "r1");
      check(
        state.stopped?.breakpoint === "bad" &&
          json(instance.machine.path) === json(["Bad", "Recover"]) &&
          state.held[0]?.event === "ok",
        `stopped after the failed check routed to Recover: ${json(state)}`,
      );
      await finish(api, "r1");
    },
  },
  {
    name: "breakpoints: setting them needs run.control, and a condition outside the CEL subset is refused",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["run.read", "run.debug"] });
      const { api, bundles, audit } = await apiSetup(host, stepsLibrary(), policy);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      await refused(
        api.setBreakpoints(bob, "r1", [{ kind: "event", event: "go" }]),
        "AccessDeniedError",
      );
      check(
        audit.refused.some((r) => r.act === "run.control" && r.actor.id === "bob"),
        `audited: ${json(audit.refused)}`,
      );
      await refused(
        api.setBreakpoints(alice, "r1", [{ kind: "event", event: "go", condition: "a = 1" }]),
        "CelError",
      );
      await refused(
        api.setBreakpoints(alice, "r1", [{ kind: "data" } as never]),
        "BreakpointError",
      );
      check((await api.control(bob, "r1")).breakpoints.length === 0, "nothing was set");
      await finish(api, "r1");
    },
  },
  {
    name: "breakpoints: setting the list again keeps the hits of the breakpoints it keeps unchanged (statewalker-fsm#352)",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, loopLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      await api.setBreakpoints(alice, "r1", [
        { id: "count", kind: "state", state: "Count" },
        { id: "toggled", kind: "state", state: "Count", hitCondition: "== 99" },
        { id: "changed", kind: "state", state: "Count", condition: "true" },
      ]);
      await api.continue(alice, "r1");
      const stopped = await heldIn(api, alice, "r1");
      check(
        stopped.stopped?.breakpoint === "count" && stopped.breakpoints.every((b) => b.hits === 1),
        `stopped on the second entry of Count, each breakpoint hit once: ${json(stopped)}`,
      );
      // Another debugger's edit: the list again, one disabled, one with a new condition, one new.
      const set = await api.setBreakpoints(alice, "r1", [
        { id: "count", kind: "state", state: "Count" },
        { id: "toggled", kind: "state", state: "Count", hitCondition: "== 99", enabled: false },
        { id: "changed", kind: "state", state: "Count", condition: "false" },
        { id: "new", kind: "state", state: "Count" },
      ]);
      const hits = Object.fromEntries(set.map((b) => [b.id, b.hits]));
      check(
        json(hits) === json({ count: 1, toggled: 1, changed: 0, new: 0 }),
        `unchanged and toggled keep their hits; changed and new start at 0: ${json(set)}`,
      );
      await finish(api, "r1");
    },
  },
  {
    name: "breakpoints: continuing from an event breakpoint commits the event it stopped at",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, loopLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      await api.setBreakpoints(alice, "r1", [
        { id: "again2", kind: "event", event: "again", condition: "facts.n == 2" },
      ]);
      await api.continue(alice, "r1");
      const stopped = await heldIn(api, alice, "r1");
      check(stopped.stopped?.breakpoint === "again2", `stopped: ${json(stopped)}`);
      // The breakpoint stays set: continuing lets this proposal through, and the run ends.
      await api.continue(alice, "r1");
      await until(async () => (await api.run(alice, "r1")).status === "completed", "the end");
    },
  },
];
