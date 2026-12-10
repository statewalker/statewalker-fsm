// Timer and cancel scenarios, on the manual clock: `after` timers and leaf timeouts fire as timer
// steps, overdue timers fire on load in order, request deadlines expire or answer by default, and
// runs end by Cancel (handled by the chart or not, children first), by Terminate, or by a cancel
// that outlives its grace period. Each is checked in the history and in a restore. Timers are
// clock observations (statewalker-root#693): nothing about them is stored, and a reload recomputes
// them from the visit's entry.
import type { HistoryEntry } from "../history/index.ts";
import { readEntries, setup, user } from "./engine-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

const MIN = 60_000;
const NEVER = `export const Wait = { watch: [], observe: () => undefined };\n`;
const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const tick = () => new Promise((r) => setTimeout(r, 5));

async function until(condition: () => boolean, what: string) {
  for (let i = 0; i < 400 && !condition(); i++) await tick();
  check(condition(), `timed out waiting until ${what}`);
}

/** A one-process library `P`; states get a description and an outcome. */
function processLibrary(
  states: Array<Record<string, unknown>>,
  transitions: string[][],
  code: Record<string, string>,
) {
  const files: Record<string, string> = {
    "P/process.json": file({ name: "P", version: 1, description: "A timed process." }),
    "P/process.fsm.json": file({
      key: "P",
      description: "A timed process.",
      outcome: "Done.",
      transitions,
      states: states.map((s) => ({ description: `${s.key}.`, outcome: "Done.", ...s })),
    }),
  };
  for (const [path, text] of Object.entries(code)) files[`P/${path}`] = text;
  return files;
}

/** `Outer` (10m timer: `early`) holds `Wait` (20m timer: `late`). */
function nestedTimers() {
  return processLibrary(
    [
      {
        key: "Outer",
        after: { "10m": "early" },
        events: { early: "The outer timer.", late: "The inner timer." },
        transitions: [
          ["", "*", "Wait"],
          ["Wait", "late", ""],
        ],
        states: [
          {
            key: "Wait",
            description: "Wait.",
            outcome: "Waited.",
            after: { "20m": "late" },
            events: { late: "The inner timer." },
          },
        ],
      },
    ],
    [
      ["", "*", "Outer"],
      ["Outer", "early", ""],
      ["Outer", "late", ""],
    ],
    { "triggers/wait.ts": NEVER },
  );
}

/** `Review` asks `ok` with a one-hour deadline; `expired` when nobody answered it. */
function deadlineLibrary(ask: Record<string, unknown>) {
  return processLibrary(
    [
      {
        key: "Review",
        events: { approve: "Approved.", reject: "Rejected.", expired: "Nobody answered." },
        asks: { ok: { kind: "approval", message: "Approve?", deadline: "1h", ...ask } },
        outputs: { variables: [{ name: "decision", description: "What came of the request." }] },
      },
    ],
    [
      ["", "*", "Review"],
      ["Review", "approve", ""],
      ["Review", "reject", ""],
      ["Review", "expired", ""],
    ],
    {
      "handlers/main/review.ts": [
        `export function Review(ctx: any) {`,
        `  ctx.form("ok");`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/review.ts": [
        `import { observe } from "@statewalker/fsm-process.core/triggers";`,
        `export const Review = observe({ watch: ["form:ok"] }, (d) => {`,
        `  const r: any = d.get("form:ok");`,
        `  const event =`,
        `    r?.status === "answered"`,
        `      ? r.answer.value.decision`,
        `      : r?.status === "expired" || r?.status === "declined"`,
        `        ? "expired"`,
        `        : undefined;`,
        `  return event && { event, assign: { decision: event } };`,
        `});`,
        ``,
      ].join("\n"),
    },
  );
}

/** `Work` asks and waits; with `handled`, `cancel` goes to `Undo` (which never ends if `stuck`). */
function cancelLibrary(options: { handled?: boolean; stuck?: boolean } = {}) {
  const handled = options.handled ?? false;
  return processLibrary(
    [
      {
        key: "Work",
        after: { "1h": "done" },
        asks: { ok: { kind: "approval", message: "Approve?" } },
        outputs: { variables: [{ name: "approved", description: "Whether it was approved." }] },
        events: { done: "Done." },
      },
      ...(handled ? [{ key: "Undo", events: { undone: "Undone." } }] : []),
    ],
    [
      ["", "*", "Work"],
      ["Work", "done", ""],
      ...(handled
        ? [
            ["*", "cancel", "Undo"],
            ["Undo", "undone", ""],
          ]
        : []),
    ],
    {
      "handlers/main/work.ts": [
        `export function Work(ctx: any) {`,
        `  ctx.form("ok");`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/work.ts": [
        `import { observe } from "@statewalker/fsm-process.core/triggers";`,
        `export const Work = { watch: [], observe: () => undefined };`,
        ...(handled
          ? [
              options.stuck
                ? `export const Undo = { watch: [], observe: () => undefined };`
                : `export const Undo = observe({ watch: [] }, () => "undone");`,
            ]
          : []),
        ``,
      ].join("\n"),
    },
  );
}

/** `Fan` spawns two `Child`ren that wait; `skip` leaves `Spread`. */
function fanLibrary() {
  return {
    "Fan/process.json": file({ name: "Fan", version: 1, description: "Fan out." }),
    "Fan/process.fsm.json": file({
      key: "Fan",
      description: "Fan out.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Spread"],
        ["Spread", "skip", ""],
      ],
      states: [
        {
          key: "Spread",
          description: "Spawn.",
          outcome: "Spawned.",
          spawns: ["Child"],
          outputs: { variables: [{ name: "spread", description: "The children spawned." }] },
          events: { skip: "Skip the children." },
        },
      ],
    }),
    "Fan/triggers/spread.ts": `export const Spread = { watch: [], observe: () => undefined };\n`,
    "Fan/handlers/main/spread.ts": [
      `export async function Spread(ctx: any) {`,
      `  ctx.spawn("a", { process: "Child", item: "a" });`,
      `  ctx.spawn("b", { process: "Child", item: "b" });`,
      `}`,
      ``,
    ].join("\n"),
    "Child/process.json": file({ name: "Child", version: 1, description: "Wait." }),
    "Child/process.fsm.json": file({
      key: "Child",
      description: "Wait.",
      outcome: "Waited.",
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "done", ""],
      ],
      states: [
        { key: "Wait", description: "Wait.", outcome: "Waited.", events: { done: "Done." } },
      ],
    }),
    "Child/triggers/wait.ts": NEVER,
  };
}

const ofType = (entries: Array<Record<string, unknown>>, type: string) =>
  entries.filter((e) => e.type === type);

export const timerScenarios: Scenario[] = [
  {
    name: "timers: an after timer fires as a timer step; restore gives it back until then",
    replay: true,
    async run(host) {
      const s = await setup(host, nestedTimers());
      const start = s.clock.now();
      const run = await s.engine.start({
        process: s.hashes.get("P") as string,
        actor: user,
        runId: "r1",
      });
      await until(
        () => run.snapshot()[0].triggers?.some((r) => r.state === "Wait" && r.armed) ?? false,
        "Wait is armed",
      );
      // Nothing about the timers is stored: the snapshot holds the visits' records, and the clock
      // is set to the earliest wake-up computed from them.
      const restored = (await s.history.restore("r1")).instances[0];
      check(!("timers" in restored), `the snapshot holds no timers: ${json(restored)}`);
      check(
        json(restored.triggers?.map((r) => [r.state, r.enteredAt])) ===
          json([
            ["P", start],
            ["Outer", start],
            ["Wait", start],
          ]),
        `the visits' entries: ${json(restored.triggers)}`,
      );
      check(s.clock.alarm === start + 10 * MIN, `the earliest wake-up: ${s.clock.alarm}`);
      s.clock.advance(5 * MIN);
      // A reload, before the timer is due: the timer is recomputed from the visit's entry.
      run.control.hold();
      const second = s.another();
      const resumed = await second.history.resume("r1");
      await until(() => s.clock.alarm === start + 10 * MIN, "the reload arms the clock again");
      s.clock.advance(5 * MIN);
      const end = await resumed.finished;
      check(end.event === "early", `the outer timer ends the run: ${json(end)}`);
      const steps = ofType(await readEntries(second.history, "r1"), "step").slice(1);
      check(
        json(steps.map((e) => [e.event, e.source, e.facts])) ===
          json([
            [
              "early",
              "timer",
              { timer: "Outer/after/10m", fireAt: start + 10 * MIN, firedAt: start + 10 * MIN },
            ],
          ]),
        `the firing step: ${json(steps)}`,
      );
      const after = (await second.history.restore("r1")).instances[0];
      check(
        !("timers" in after) && after.triggers === undefined,
        `no timer and no visit is left: ${json(after)}`,
      );
    },
  },
  {
    name: "timers: overdue timers fire on load, in fireAt order",
    replay: true,
    async run(host) {
      const first = await setup(host, nestedTimers());
      const run = await first.engine.start({
        process: first.hashes.get("P") as string,
        actor: user,
        runId: "r1",
      });
      run.control.hold();
      const start = first.clock.now();
      first.clock.advance(60 * MIN);
      // Another engine, as after a restart: both timers are overdue; the outer one fires first and
      // exits Wait, so Wait's timer never fires.
      const second = first.another();
      const resumed = await second.history.resume("r1");
      const end = await resumed.finished;
      check(end.event === "early", `the earliest timer fires first: ${json(end)}`);
      const steps = ofType(await readEntries(second.history, "r1"), "step").slice(1);
      check(
        json(steps.map((e) => [e.event, e.facts])) ===
          json([
            [
              "early",
              { timer: "Outer/after/10m", fireAt: start + 10 * MIN, firedAt: start + 60 * MIN },
            ],
          ]),
        `late, never skipped: ${json(steps)}`,
      );
    },
  },
  {
    name: "timers: a leaf's timeout, unrouted, fails the step check",
    replay: true,
    async run(host) {
      const files = processLibrary(
        [{ key: "Work", timeout: "5m", events: { done: "Done." } }],
        [
          ["", "*", "Work"],
          ["Work", "done", ""],
          ["*", "failed", ""],
        ],
        {
          "triggers/work.ts": `export const Work = { watch: [], observe: () => undefined };\n`,
        },
      );
      const s = await setup(host, files);
      const run = await s.engine.start({
        process: s.hashes.get("P") as string,
        actor: user,
        runId: "r1",
      });
      s.clock.advance(5 * MIN);
      check((await run.finished).status === "failed", "the run fails");
      const step = ofType(await readEntries(s.history, "r1"), "step")[1];
      const facts = step?.facts as Record<string, unknown> | undefined;
      check(
        step?.event === "failed" && facts?.check === "timeout" && facts?.timer === "Work/timeout",
        `a failed timeout check: ${json(step)}`,
      );
    },
  },
  {
    name: "timers: a deadline expires its request, or answers with its default",
    replay: true,
    async run(host) {
      const expiring = await setup(host, deadlineLibrary({}));
      const run = await expiring.engine.start({
        process: expiring.hashes.get("P") as string,
        actor: user,
        runId: "r1",
      });
      await until(
        () => (expiring.engine.data("r1")?.list().length ?? 0) === 1,
        "the request opens",
      );
      expiring.clock.advance(60 * MIN);
      check((await run.finished).event === "expired", "the request expires");
      const closed = ofType(await readEntries(expiring.history, "r1"), "close");
      check(
        json(closed.map((e) => [e.id, e.status])) === json([["ok", "expired"]]),
        `the request is closed expired: ${json(closed)}`,
      );

      const defaulting = await setup(
        host,
        deadlineLibrary({ onExpiry: "default", default: { decision: "reject" } }),
      );
      const other = await defaulting.engine.start({
        process: defaulting.hashes.get("P") as string,
        actor: user,
        runId: "r2",
      });
      await until(() => (defaulting.engine.data("r2")?.list().length ?? 0) === 1, "it opens");
      defaulting.clock.advance(60 * MIN);
      check((await other.finished).event === "reject", "the default answers it");
      const answers = ofType(await readEntries(defaulting.history, "r2"), "answer");
      check(
        json(answers.map((e) => [e.actor, e.answer])) ===
          json([["deadline", { action: "accept", value: { decision: "reject" } }]]),
        `answered by the deadline: ${json(answers)}`,
      );
    },
  },
  {
    name: "cancel: unhandled, the request is withdrawn, the states exit and the run ends cancelled",
    replay: true,
    async run(host) {
      const s = await setup(host, cancelLibrary());
      const run = await s.engine.start({
        process: s.hashes.get("P") as string,
        actor: user,
        runId: "r1",
      });
      await until(() => (s.engine.data("r1")?.list().length ?? 0) === 1, "the request opens");
      const end = await run.cancel({ actor: user });
      check(
        json(end) === json({ status: "cancelled", event: "cancel" }),
        `cancelled: ${json(end)}`,
      );
      const entries = await readEntries(s.history, "r1");
      // The handler's declared outputs are recorded at its entry (`outputs`); not part of the end.
      const types = entries
        .map((e) => e.type)
        .filter((t) => t !== "step" && t !== "start" && t !== "outputs");
      check(
        json(types) === json(["request", "cancel", "close", "end"]),
        `cancel, withdraw, end: ${json(entries)}`,
      );
      check(
        json({ ...ofType(entries, "cancel")[0], triggers: undefined }) ===
          json({
            type: "cancel",
            instance: "root",
            actor: user,
            at: s.clock.now(),
            handled: false,
            // The grace period's end is the cancel's own fact; its timer is recomputed from it.
            graceUntil: s.clock.now() + MIN,
          }),
        `the cancel entry: ${json(ofType(entries, "cancel"))}`,
      );
      const state = await s.history.restore("r1");
      check(state.run.status === "cancelled", `run.json says cancelled: ${json(state.run)}`);
      check(
        !("timers" in state.instances[0]) && state.instances[0].triggers === undefined,
        `its visits are dropped: ${json(state.instances[0])}`,
      );
    },
  },
  {
    name: "cancel: the chart handles cancel with a compensation state",
    replay: true,
    async run(host) {
      const s = await setup(host, cancelLibrary({ handled: true }));
      const run = await s.engine.start({
        process: s.hashes.get("P") as string,
        actor: user,
        runId: "r1",
      });
      await until(() => (s.engine.data("r1")?.list().length ?? 0) === 1, "the request opens");
      const end = await run.cancel({ actor: user });
      check(
        json(end) === json({ status: "cancelled", event: "undone" }),
        `compensated: ${json(end)}`,
      );
      const steps = ofType(await readEntries(s.history, "r1"), "step").slice(1);
      check(
        json(steps.map((e) => [e.event, e.source])) ===
          json([
            ["cancel", "forced"],
            ["undone", "trigger"],
          ]),
        `cancel is an event of the chart: ${json(steps)}`,
      );
    },
  },
  {
    name: "cancel: past the grace period, the run is terminated",
    replay: true,
    async run(host) {
      const s = await setup(host, cancelLibrary({ handled: true, stuck: true }));
      const run = await s.engine.start({
        process: s.hashes.get("P") as string,
        actor: user,
        runId: "r1",
      });
      await until(() => (s.engine.data("r1")?.list().length ?? 0) === 1, "the request opens");
      void run.cancel({ actor: user, grace: 5 * MIN });
      await until(() => run.activePath().includes("Undo"), "Undo runs");
      s.clock.advance(5 * MIN);
      const end = await run.finished;
      check(end.status === "terminated", `terminated: ${json(end)}`);
      const terminate = ofType(await readEntries(s.history, "r1"), "terminate");
      check(
        json(terminate) ===
          json([{ type: "terminate", instance: "root", reason: "grace", at: s.clock.now() }]),
        `the terminate entry: ${json(terminate)}`,
      );
      check((await s.history.restore("r1")).run.status === "terminated", "run.json says so");
    },
  },
  {
    name: "cancel: children are cancelled first; terminate ends them all at once",
    replay: true,
    async run(host) {
      for (const how of ["cancel", "terminate"] as const) {
        const s = await setup(host, fanLibrary());
        const run = await s.engine.start({
          process: s.hashes.get("Fan") as string,
          actor: user,
          runId: "r1",
        });
        await until(
          () => run.snapshot().length === 3 && run.snapshot().every((i) => i.machine.path.length),
          "both children wait",
        );
        await (how === "cancel" ? run.cancel({ actor: user }) : run.terminate({ actor: user }));
        const status = how === "cancel" ? "cancelled" : "terminated";
        const ends: HistoryEntry[] = [];
        for (const instance of ["root", "root.1", "root.2"]) {
          for await (const e of s.history.entries("r1", instance))
            if (e.type === "end") ends.push(e);
        }
        check(
          json(ends.map((e) => [e.instance, e.type === "end" && e.status])) ===
            json([
              ["root", status],
              ["root.1", status],
              ["root.2", status],
            ]),
          `${how}: every instance ends ${status}: ${json(ends)}`,
        );
        const order = [...ends].sort((a, b) => (a.stamp < b.stamp ? -1 : 1)).map((e) => e.instance);
        check(order[order.length - 1] === "root", `${how}: the children end first: ${json(order)}`);
        const state = await s.history.restore("r1");
        check(
          state.instances.every((i) => i.status === status),
          `${how}: restored: ${json(state.instances.map((i) => i.status))}`,
        );
      }
    },
  },
];
