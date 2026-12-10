// Debugger changes: forced events (fire-now of a timer among them), token moves, data edits and
// answering as someone else. Each needs `run.change` and is recorded in the run history with
// its actor; a refusal goes to the host's audit (statewalker/statewalker-root#661).
import type { HistoryEntry } from "../history/index.ts";
import { alice, apiSetup, bob, grantsPolicy, until } from "./api-scenarios.ts";
import { loopLibrary } from "./breakpoint-scenarios.ts";
import { chartLibrary, heldIn, stepsLibrary } from "./control-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

const carol = { kind: "person" as const, id: "carol" };

async function refused(promise: Promise<unknown>, name: string) {
  try {
    await promise;
  } catch (error) {
    check((error as Error).name === name, `expected ${name}, got ${error}`);
    return;
  }
  check(false, `expected ${name}, but it was accepted`);
}

const ended = (api: Awaited<ReturnType<typeof apiSetup>>["api"], run: string) =>
  until(async () => (await api.run(alice, run)).status !== "running", "the end");

/** `Approve`: Review asks `ok` (an approval, persons only) and proposes the decision. */
function approveLibrary() {
  return chartLibrary(
    "Approve",
    {
      transitions: [
        ["", "*", "Review"],
        ["Review", "approve", ""],
        ["Review", "reject", ""],
      ],
      states: [
        {
          key: "Review",
          events: { approve: "Approved.", reject: "Rejected." },
          outputs: { variables: [{ name: "decision", description: "What was decided." }] },
          asks: {
            ok: { kind: "approval", message: "Approve?", addressee: { kinds: ["person"] } },
          },
        },
      ],
    },
    {
      "handlers/main/review.ts": `export function Review(ctx: any) {\n  ctx.form("ok");\n}\n`,
      "triggers/review.ts": [
        `import { observe } from "@statewalker/fsm-process.core/triggers";`,
        `export const Review = observe({ watch: ["form:ok"] }, (d) => {`,
        `  const r: any = d.get("form:ok");`,
        `  if (r?.status !== "answered") return undefined;`,
        `  const decision = r.answer.value.decision;`,
        `  return { event: decision, assign: { decision } };`,
        `});`,
        ``,
      ].join("\n"),
    },
  );
}

const entriesOf = async (
  api: Awaited<ReturnType<typeof apiSetup>>["api"],
  run: string,
): Promise<HistoryEntry[]> => (await api.history(alice, run)).entries;

export const changeScenarios: Scenario[] = [
  {
    name: "debugger changes: a forced event commits in the instance named, recorded with its actor",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["run.read", "run.debug", "run.control"] });
      const { api, bundles, audit } = await apiSetup(host, stepsLibrary(), policy);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      await refused(api.force(bob, "r1", { event: "go" }), "AccessDeniedError");
      check(
        audit.refused.some((r) => r.act === "run.change" && r.actor.id === "bob"),
        `the refusal is audited: ${json(audit.refused)}`,
      );
      const committed = await api.force(alice, "r1", {
        instance: "root",
        event: "go",
        facts: { why: "test" },
      });
      check(committed, "the forced event commits while the run is paused");
      const step = (await entriesOf(api, "r1")).find((e) => e.type === "step" && e.step === 1);
      check(
        step?.type === "step" &&
          step.source === "forced" &&
          step.event === "go" &&
          step.actor?.id === "alice" &&
          json(step.facts) === json({ why: "test" }),
        `recorded as forced by alice: ${json(step)}`,
      );
      await api.continue(alice, "r1");
      await ended(api, "r1");
    },
  },
  {
    name: "debugger changes: fire-now fires a pending timer at once, as a forced firing",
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
      const { api, bundles } = await apiSetup(host, files);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Timed", runId: "r1" });
      await refused(api.fireNow(alice, "r1", { timer: "Wait/after/99m" }), "RunChangeError");
      await api.fireNow(alice, "r1", { timer: "Wait/after/10m" });
      await ended(api, "r1");
      const step = (await entriesOf(api, "r1")).find((e) => e.type === "step" && e.step === 1);
      check(
        step?.type === "step" &&
          step.source === "forced" &&
          step.event === "late" &&
          step.actor?.id === "alice" &&
          step.facts?.timer === "Wait/after/10m",
        `the firing is a forced step by alice, without waiting ten minutes: ${json(step)}`,
      );
    },
  },
  {
    name: "debugger changes: moving the token jumps the active path, keeping the common states",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, stepsLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      await refused(
        api.move(alice, "r1", { path: ["Steps", "Main", "Nowhere"] }),
        "RunChangeError",
      );
      await api.move(alice, "r1", { path: ["Steps", "Main", "Final"] });
      const [root] = await api.instances(alice, "r1");
      check(
        json(root.machine.path) === json(["Steps", "Main", "Final"]) && root.visits.Main === 1,
        `moved to Final, Main's visit kept: ${json(root)}`,
      );
      const moved = (await entriesOf(api, "r1")).find((e) => e.type === "step" && e.step === 1);
      check(
        moved?.type === "step" &&
          moved.source === "moved" &&
          moved.actor?.id === "alice" &&
          json(moved.from) === json(["Steps", "Main", "Prep"]) &&
          json(moved.visits) === json({ Final: 1 }),
        `recorded as a move by alice: ${json(moved)}`,
      );
      await api.continue(alice, "r1");
      await ended(api, "r1");
      check((await api.run(alice, "r1")).status === "completed", "the run completes from there");
    },
  },
  {
    name: "debugger changes: data edits set variables and files, recorded with their actor",
    replay: true,
    async run(host) {
      const { api, bundles, history } = await apiSetup(host, loopLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Loop", runId: "r1", paused: true });
      await heldIn(api, alice, "r1");
      await api.edit(alice, "r1", {
        variables: { set: { n: 2, note: "edited" } },
        files: { "notes.md": "# Edited\n" },
      });
      const [root] = await api.instances(alice, "r1");
      check(root.variables.n === 2, `n is set: ${json(root.variables)}`);
      const edit = (await entriesOf(api, "r1")).find((e) => e.type === "edit");
      check(
        edit?.type === "edit" &&
          edit.actor.id === "alice" &&
          json(edit.files) === json(["notes.md"]) &&
          json(edit.variables) === json({ set: { n: 2, note: "edited" } }),
        `the edit entry: ${json(edit)}`,
      );
      // The held proposal was made before the edit (n was 1); the next visit counts on from 2.
      await api.continue(alice, "r1");
      await ended(api, "r1");
      const restored = await history.restore("r1");
      check(
        restored.instances[0].variables.n === 3 &&
          restored.instances[0].variables.note === "edited" &&
          (await restored.read("root", "notes.md")) === "# Edited\n",
        `the edit is part of the history: ${json(restored.instances[0].variables)}`,
      );
    },
  },
  {
    name: "debugger changes: answering as someone else needs run.change and records both",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({
        alice: ["*"],
        carol: ["run.read", "run.answer"],
      });
      const { api, bundles } = await apiSetup(host, approveLibrary(), policy);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Approve", runId: "r1" });
      const address = { instance: "root", state: "Review", key: "ok" };
      await until(
        async () => (await api.stateData(alice, "r1")).some((d) => d.record.type === "request"),
        "the request",
      );
      const write = { action: "accept" as const, value: { decision: "approve" } };
      await refused(api.answer(carol, "r1", address, write, { as: bob }), "AccessDeniedError");
      const outcome = await api.answer(alice, "r1", address, write, { as: bob });
      check(outcome.accepted, `accepted: ${json(outcome)}`);
      await ended(api, "r1");
      const answer = (await entriesOf(api, "r1")).find((e) => e.type === "answer");
      check(
        answer?.type === "answer" &&
          typeof answer.actor === "object" &&
          answer.actor.id === "bob" &&
          answer.by?.id === "alice",
        `answered as bob, by alice: ${json(answer)}`,
      );
      check(carol.kind === "person", "carol is a person");
    },
  },
];
