// Trigger scenarios (statewalker-root#693): triggers observe the data they declare; a change made
// while a run was unloaded fires its trigger after a reload from the history; timers are clock
// observations, recomputed after a reload, and nothing about them is stored.
import { dataFolder } from "../core/index.ts";
import { readEntries, type Setup, setup, user } from "./engine-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

const MIN = 60_000;
const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const encoder = new TextEncoder();

/** `Wait` watches its inbox (a subscription) and its `ready` variable (an observation). */
function inboxLibrary(): Record<string, string> {
  return {
    "Inbox/process.json": file({ name: "Inbox", version: 1, description: "Wait for mail." }),
    "Inbox/process.fsm.json": file({
      key: "Inbox",
      description: "Wait for a file in the inbox.",
      outcome: "A file arrived.",
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "received", "Ready"],
        ["Ready", "ready", ""],
      ],
      states: [
        {
          key: "Wait",
          description: "Wait for a file.",
          outcome: "A file arrived.",
          after: { "1h": "received" },
          events: { received: "A file arrived, or an hour passed." },
        },
        {
          key: "Ready",
          description: "Wait until ready.",
          outcome: "Ready.",
          events: { ready: "The ready flag is set." },
        },
      ],
    }),
    "Inbox/triggers/wait.ts": [
      `import { observe, watchFolder } from "@statewalker/fsm-process.core/triggers";`,
      `export const Wait = watchFolder("/inbox", { added: "received" });`,
      `export const Ready = observe({ watch: ["var:ready"] }, (d) =>`,
      `  d.get("var:ready") === true ? "ready" : undefined,`,
      `);`,
      ``,
    ].join("\n"),
  };
}

/** Lets the engine settle: its evaluations and commits are chains of promises. */
async function settle(until: () => boolean) {
  for (let i = 0; i < 500 && !until(); i++) await new Promise((r) => setTimeout(r, 0));
  check(until(), "the run did not settle");
}

async function started(s: Setup) {
  const run = await s.engine.start({
    process: s.hashes.get("Inbox") as string,
    actor: user,
    runId: "r1",
  });
  await settle(
    () => run.snapshot()[0].triggers?.some((r) => r.state === "Wait" && r.armed) ?? false,
  );
  return run;
}

export const triggerScenarios: Scenario[] = [
  {
    name: "triggers: a file added while the run was unloaded fires its subscription after a reload",
    replay: true,
    async run(host) {
      const first = await setup(host, inboxLibrary());
      const run = await started(first);
      run.control.hold();
      // The run is unloaded; a file arrives in its inbox.
      await first.runStore.files.write(`${dataFolder("r1", "root")}/inbox/a.txt`, [
        encoder.encode("mail"),
      ]);
      const second = first.another();
      const resumed = await second.history.resume("r1");
      await settle(() => resumed.activePath().includes("Ready"));
      // An observation: a variable changed by a debugger's edit.
      await resumed.control.edit("root", { variables: { set: { ready: true } } }, { actor: user });
      const end = await resumed.finished;
      check(end.event === "ready", `the observation fired: ${json(end)}`);
      const steps = (await readEntries(second.history, "r1")).filter((e) => e.type === "step");
      const received = steps.find((e) => e.event === "received");
      check(
        json(received?.facts) === json({ name: "a.txt", path: "/inbox/a.txt" }),
        `the subscription delivered the new file: ${json(steps)}`,
      );
      check(received?.source === "trigger", `a trigger step, not the timer: ${json(received)}`);
    },
  },
  {
    name: "triggers: the leaf entry stores its trigger records and cursor; no timers are stored",
    replay: true,
    async run(host) {
      const first = await setup(host, inboxLibrary());
      const run = await started(first);
      const entries = await readEntries(first.history, "r1");
      const entered = entries.find((e) => e.type === "step" && e.step === 0);
      check(
        json(entered?.triggers) ===
          json([
            { state: "Inbox", visit: 1, enteredAt: first.clock.now() },
            { state: "Wait", visit: 1, enteredAt: first.clock.now(), armed: true, seen: [] },
          ]),
        `the records travel with the entry that made them: ${json(entered)}`,
      );
      check(
        entries.every((e) => !("timers" in e)),
        `no entry holds timers: ${json(entries)}`,
      );
      const restored = await first.history.restore("r1");
      check(!("timers" in restored.instances[0]), "the snapshot holds no timers");
      await run.terminate({ actor: user });
    },
  },
  {
    name: "triggers: a timer that came due while the run was unloaded fires after a reload",
    replay: true,
    async run(host) {
      const first = await setup(host, inboxLibrary());
      const run = await started(first);
      const start = first.clock.now();
      run.control.hold();
      first.clock.advance(90 * MIN);
      const second = first.another();
      const resumed = await second.history.resume("r1");
      await settle(() => resumed.activePath().includes("Ready"));
      await resumed.terminate({ actor: user });
      const steps = (await readEntries(second.history, "r1")).filter((e) => e.type === "step");
      const received = steps.find((e) => e.event === "received");
      check(
        received?.source === "timer" &&
          json(received.facts) ===
            json({ timer: "Wait/after/1h", fireAt: start + 60 * MIN, firedAt: start + 90 * MIN }),
        `the timer was recomputed from the visit's entry: ${json(received)}`,
      );
    },
  },
];
