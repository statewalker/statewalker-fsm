// Run control scenarios: a debugger pauses a live run, steps it one held proposal at a time (into,
// over, out, the focused instance only) and continues it; timers coming due while it is paused
// are held (statewalker/statewalker-root#661).
import type { Actor } from "../core/index.ts";
import type { EngineApi, RunControlState } from "../debug/index.ts";
import { alice, apiSetup, until } from "./api-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** A process `name` with the given chart; each state gets a description and an outcome. */
export function chartLibrary(
  name: string,
  chart: { transitions: string[][]; states: Array<Record<string, unknown>> },
  code: Record<string, string>,
  extra: Record<string, unknown> = {},
) {
  const describe = (s: Record<string, unknown>): Record<string, unknown> => ({
    description: `${s.key}.`,
    outcome: "Done.",
    ...s,
    ...(Array.isArray(s.states)
      ? { states: (s.states as Array<Record<string, unknown>>).map(describe) }
      : {}),
  });
  const files: Record<string, string> = {
    [`${name}/process.json`]: file({ name, version: 1, description: `${name}.`, ...extra }),
    [`${name}/process.fsm.json`]: file({
      key: name,
      description: `${name}.`,
      outcome: "Done.",
      transitions: chart.transitions,
      states: chart.states.map(describe),
    }),
  };
  for (const [path, text] of Object.entries(code)) files[`${name}/${path}`] = text;
  return files;
}

/** A trigger file proposing `event` at once. */
const proposes = (state: string, event: string) =>
  `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const ${state} = observe({ watch: [] }, () => "${event}");\n`;

/**
 * `Steps`: Main holds Prep → Inner → Final; Inner holds A → B. Every leaf proposes at once:
 * Prep `go`, A `a`, B `b`, Final `fin`.
 */
export function stepsLibrary() {
  return chartLibrary(
    "Steps",
    {
      transitions: [
        ["", "*", "Main"],
        ["Main", "fin", ""],
      ],
      states: [
        {
          key: "Main",
          events: { fin: "Finished." },
          transitions: [
            ["", "*", "Prep"],
            ["Prep", "go", "Inner"],
            ["Inner", "b", "Final"],
            ["Final", "fin", ""],
          ],
          states: [
            { key: "Prep", events: { go: "Prepared." } },
            {
              key: "Inner",
              events: { b: "B is done." },
              transitions: [
                ["", "*", "A"],
                ["A", "a", "B"],
                ["B", "b", ""],
              ],
              states: [
                { key: "A", events: { a: "A is done." } },
                { key: "B", events: { b: "B is done." } },
              ],
            },
            { key: "Final", events: { fin: "Finished." } },
          ],
        },
      ],
    },
    {
      "triggers/prep.ts": proposes("Prep", "go"),
      "triggers/a.ts": proposes("A", "a"),
      "triggers/b.ts": proposes("B", "b"),
      "triggers/final.ts": proposes("Final", "fin"),
    },
  );
}

/** Waits until the run is paused with a proposal of `instance` held; resolves the state. */
export async function heldIn(
  api: EngineApi,
  actor: Actor,
  run: string,
  instance = "root",
): Promise<RunControlState> {
  let state: RunControlState | undefined;
  await until(async () => {
    state = await api.control(actor, run);
    return state.status === "paused" && state.held.some((h) => h.instance === instance);
  }, `a held proposal of ${instance}`);
  return state as RunControlState;
}

const pathOf = async (api: EngineApi, run: string, instance = "root") =>
  (await api.instances(alice, run)).find((i) => i.instance === instance)?.machine.path ?? [];

export const controlScenarios: Scenario[] = [
  {
    name: "Run control: a run started paused steps into one held proposal at a time",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, stepsLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      let state = await heldIn(api, alice, "r1");
      check(
        json(state.held.map((h) => [h.instance, h.event, h.source])) ===
          json([["root", "go", "trigger"]]),
        `Prep's proposal is held: ${json(state)}`,
      );
      check(state.stopped?.reason === "entry", `stopped on entry: ${json(state.stopped)}`);
      state = await api.step(alice, "r1", { kind: "into" });
      check(state.stopped?.reason === "step", `stopped after the step: ${json(state.stopped)}`);
      check(
        json(await pathOf(api, "r1")) === json(["Steps", "Main", "Inner", "A"]),
        "one step entered Inner/A",
      );
      state = await heldIn(api, alice, "r1");
      check(state.held[0].event === "a", `A's proposal is held next: ${json(state.held)}`);
      await api.step(alice, "r1", { kind: "into" });
      check(
        json(await pathOf(api, "r1")) === json(["Steps", "Main", "Inner", "B"]),
        "the next step entered B",
      );
      await api.continue(alice, "r1");
      await until(async () => (await api.run(alice, "r1")).status === "completed", "the end");
    },
  },
  {
    name: "Run control: step over runs through a composite state; step out leaves it",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, stepsLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      // Over Prep's `go`: Inner's steps run through, the run stops at Final's proposal.
      await api.step(alice, "r1", { kind: "over" });
      let state = await heldIn(api, alice, "r1");
      check(
        json(await pathOf(api, "r1")) === json(["Steps", "Main", "Final"]) &&
          state.held[0]?.event === "fin" &&
          state.stopped?.reason === "step",
        `stepping over Prep stops at Final: ${json(state)}`,
      );

      const second = await apiSetup(host, stepsLibrary());
      await second.api.publish(alice, second.bundles);
      await second.api.start(alice, { process: "Steps", runId: "r2", paused: true });
      await heldIn(second.api, alice, "r2");
      await second.api.step(alice, "r2", { kind: "into" });
      await heldIn(second.api, alice, "r2");
      check(
        json(await pathOf(second.api, "r2")) === json(["Steps", "Main", "Inner", "A"]),
        "into Inner/A",
      );
      // Out of A: A's and B's steps run, the run stops once Inner is left.
      await second.api.step(alice, "r2", { kind: "out" });
      state = await heldIn(second.api, alice, "r2");
      check(
        json(await pathOf(second.api, "r2")) === json(["Steps", "Main", "Final"]) &&
          state.held[0]?.event === "fin",
        `stepping out of A stops after Inner: ${json(state)}`,
      );
      for (const [{ api: each }, run] of [
        [{ api }, "r1"],
        [second, "r2"],
      ] as const) {
        await each.continue(alice, run);
        await until(async () => (await each.run(alice, run)).status === "completed", "the end");
      }
    },
  },
  {
    name: "Run control: focused stepping commits only the focused instance's proposals",
    replay: true,
    async run(host) {
      const files = {
        ...chartLibrary(
          "Parent",
          {
            transitions: [
              ["", "*", "Spawn"],
              ["Spawn", "next", "Last"],
              ["Last", "fin", ""],
            ],
            states: [
              {
                key: "Spawn",
                spawns: ["Kid"],
                outputs: { variables: [{ name: "spawned", description: "The child is spawned." }] },
                events: { next: "Spawned." },
              },
              { key: "Last", events: { fin: "Finished." } },
            ],
          },
          {
            "handlers/main/spawn.ts": `export async function Spawn(ctx: any) {\n  ctx.spawn("kid", { process: "Kid" });\n}\n`,
            "triggers/spawn.ts": `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Spawn = observe({ watch: [] }, () => ({ event: "next", assign: { spawned: true } }));\n`,
            "triggers/last.ts": proposes("Last", "fin"),
          },
        ),
        ...chartLibrary(
          "Kid",
          {
            transitions: [
              ["", "*", "One"],
              ["One", "one", "Two"],
              ["Two", "two", ""],
            ],
            states: [
              { key: "One", events: { one: "One." } },
              { key: "Two", events: { two: "Two." } },
            ],
          },
          { "triggers/one.ts": proposes("One", "one"), "triggers/two.ts": proposes("Two", "two") },
        ),
      };
      const { api, bundles } = await apiSetup(host, files);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Parent", runId: "r1", paused: true });
      await heldIn(api, alice, "r1", "root.1");
      await heldIn(api, alice, "r1", "root");
      // Focused on the child: its proposals commit, the parent's `next` stays held.
      await api.step(alice, "r1", { kind: "into", instance: "root.1", focus: true });
      let state = await heldIn(api, alice, "r1", "root.1");
      check(
        json(await pathOf(api, "r1", "root.1")) === json(["Kid", "Two"]) &&
          json(await pathOf(api, "r1")) === json(["Parent", "Spawn"]),
        `only the child moved: ${json(state)}`,
      );
      await api.step(alice, "r1", { kind: "over", instance: "root.1", focus: true });
      await until(
        async () =>
          (await api.instances(alice, "r1")).find((i) => i.instance === "root.1")?.status ===
          "completed",
        "the child's end",
      );
      state = await api.control(alice, "r1");
      check(
        json(await pathOf(api, "r1")) === json(["Parent", "Spawn"]) &&
          state.held.some((h) => h.instance === "root" && h.event === "next"),
        `the parent's proposal is still held: ${json(state)}`,
      );
      await api.continue(alice, "r1");
      await until(async () => (await api.run(alice, "r1")).status === "completed", "the end");
    },
  },
  {
    name: "Run control: a timer coming due in a paused run is held until the run continues",
    replay: true,
    async run(host) {
      const files = chartLibrary(
        "Timed",
        {
          transitions: [
            ["", "*", "Wait"],
            ["Wait", "late", ""],
          ],
          states: [{ key: "Wait", after: { "10m": "late" }, events: { late: "Ten minutes." } }],
        },
        { "triggers/wait.ts": `export const Wait = { watch: [], observe: () => undefined };\n` },
      );
      const { api, bundles, clock } = await apiSetup(host, files);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Timed", runId: "r1" });
      await api.pause(alice, "r1");
      clock.advance(10 * 60_000);
      const state = await heldIn(api, alice, "r1");
      check(
        state.held[0]?.source === "timer" &&
          state.held[0].timer === "Wait/after/10m" &&
          (await api.run(alice, "r1")).status === "running",
        `the firing is held: ${json(state.held)}`,
      );
      await api.continue(alice, "r1");
      await until(async () => (await api.run(alice, "r1")).status === "completed", "the end");
    },
  },
];
