// Recorded jobs (statewalker-root#696): a handler requests a job with `ctx.job`, the engine starts
// it once through the host's executor and records it under the instance's jobs folder, and a
// trigger observes its outcome as `job:<key>`. A crash between start and outcome follows the job's
// recovery policy; the exit of the visit that requested a pending job cancels it.
import { type JobExecutor, jobStore } from "../core/index.ts";
import { setup, user } from "./engine-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * `Notify` sends one notification (a job of kind `notify`) and ends `sent` with the message id,
 * or `failed` when the job failed. `policy` sets the job's recovery policy.
 */
function notifyLibrary(options: { policy?: string } = {}) {
  const request = {
    kind: "notify",
    input: { to: "ann" },
    ...(options.policy ? { recovery: options.policy } : {}),
  };
  return {
    "Notify/process.json": file({ name: "Notify", version: 1, description: "Notify a person." }),
    "Notify/process.fsm.json": file({
      key: "Notify",
      description: "Send a notification.",
      outcome: "It is sent, or it failed.",
      transitions: [
        ["", "*", "Send"],
        ["Send", "sent", ""],
        ["Send", "failed", ""],
      ],
      states: [
        {
          key: "Send",
          description: "Send it.",
          outcome: "Sent.",
          outputs: { variables: [{ name: "id", description: "The message id." }] },
          events: { sent: "It is sent.", failed: "It could not be sent." },
        },
      ],
    }),
    "Notify/handlers/main/send.ts": `export function Send(ctx: any) {\n  ctx.job("notify", ${JSON.stringify(request)});\n}\n`,
    "Notify/triggers/send.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Send = observe({ watch: ["job:notify"] }, (d) => {`,
      `  const job = d.get("job:notify") as any;`,
      `  if (job?.status === "done") return { event: "sent", assign: { id: job.outcome } };`,
      `  if (job?.status === "failed") return { event: "failed", assign: { id: null }, facts: { reason: job.error } };`,
      `  return undefined;`,
      `});`,
      ``,
    ].join("\n"),
  };
}

/** An executor counting its calls; `hold` keeps every call pending until its signal aborts. */
function counting(options: { hold?: boolean } = {}) {
  const calls: Array<{ input: unknown; signal: AbortSignal }> = [];
  const executor: JobExecutor = {
    async run(record, { signal }) {
      calls.push({ input: record.input, signal });
      if (options.hold) {
        await new Promise((resolve) => signal.addEventListener("abort", resolve));
        throw new Error("aborted");
      }
      return `msg-${(record.input as { to?: string }).to}`;
    },
  };
  return { calls, executor };
}

export const jobScenarios: Scenario[] = [
  {
    name: "jobs: a handler's job starts once, and its trigger observes its outcome",
    replay: true,
    async run(host) {
      const effect = counting();
      const s = await setup(host, notifyLibrary(), { jobs: { notify: effect.executor } });
      const run = await s.engine.start({
        process: s.hashes.get("Notify") as string,
        actor: user,
        runId: "r1",
      });
      const end = await run.finished;
      await s.history.settled("r1");
      check(end.event === "sent", `the run ends sent: ${json(end)}`);
      const root = run.snapshot().find((i) => i.instance === "root");
      check(root?.variables.id === "msg-ann", `the outcome is assigned: ${json(root?.variables)}`);
      // The replay mode reloads copies of the run, which may start it there again.
      if (!host.replay) check(effect.calls.length === 1, `one call: ${effect.calls.length}`);
      const record = await jobStore(s.runStore.files, "r1", "root").read("notify");
      check(
        record?.status === "done" && record.outcome === "msg-ann" && record.attempts.length === 1,
        `the job's record: ${json(record)}`,
      );
    },
  },
  {
    name: "jobs: a crash between start and outcome fails a job of policy fail, never resent",
    async run(host) {
      const first = counting({ hold: true });
      const s = await setup(host, notifyLibrary(), { jobs: { notify: first.executor } });
      await s.engine.start({
        process: s.hashes.get("Notify") as string,
        actor: user,
        runId: "r1",
      });
      for (let i = 0; i < 50 && !first.calls.length; i++) {
        await new Promise((r) => setTimeout(r, 2));
      }
      check(first.calls.length === 1, "the job started");
      await s.history.settled("r1");
      // The host died here: a new engine over the same store resumes the run.
      const again = counting();
      const second = s.another({ jobs: { notify: again.executor } });
      const resumed = await second.history.resume("r1");
      const end = await resumed.finished;
      check(end.event === "failed", `the run ends failed: ${json(end)}`);
      check(again.calls.length === 0, "the job is not sent again");
      const record = await jobStore(s.runStore.files, "r1", "root").read("notify");
      check(
        record?.status === "failed" && /interrupted/.test(record.error ?? ""),
        `the job's record: ${json(record)}`,
      );
    },
  },
  {
    name: "jobs: a crash between start and outcome retries a job of policy retry once",
    async run(host) {
      const first = counting({ hold: true });
      const library = notifyLibrary({ policy: "retry" });
      const s = await setup(host, library, { jobs: { notify: first.executor } });
      await s.engine.start({
        process: s.hashes.get("Notify") as string,
        actor: user,
        runId: "r1",
      });
      for (let i = 0; i < 50 && !first.calls.length; i++) {
        await new Promise((r) => setTimeout(r, 2));
      }
      await s.history.settled("r1");
      const again = counting();
      const second = s.another({ jobs: { notify: again.executor } });
      const resumed = await second.history.resume("r1");
      const end = await resumed.finished;
      check(end.event === "sent", `the run ends sent: ${json(end)}`);
      check(again.calls.length === 1, `sent once more: ${again.calls.length}`);
    },
  },
  {
    name: "jobs: the exit of the visit that requested a pending job cancels it",
    replay: true,
    async run(host) {
      const slow = counting({ hold: true });
      const fast = counting();
      const library = {
        "Race/process.json": file({ name: "Race", version: 1, description: "Two jobs." }),
        "Race/process.fsm.json": file({
          key: "Race",
          description: "The first job to end wins.",
          outcome: "One job ended.",
          transitions: [
            ["", "*", "Wait"],
            ["Wait", "next", ""],
          ],
          states: [
            {
              key: "Wait",
              description: "Start both jobs.",
              outcome: "The fast one ended.",
              outputs: { variables: [{ name: "winner", description: "The job that ended." }] },
              events: { next: "The fast job ended." },
            },
          ],
        }),
        "Race/handlers/main/wait.ts": [
          `export function Wait(ctx: any) {`,
          `  ctx.job("slow", { kind: "slow", input: {} });`,
          `  ctx.job("fast", { kind: "fast", input: {} });`,
          `}`,
          ``,
        ].join("\n"),
        "Race/triggers/wait.ts": `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Wait = observe({ watch: ["job:*"] }, (d) =>\n  (d.get("job:fast") as any)?.status === "done" ? { event: "next", assign: { winner: "fast" } } : undefined,\n);\n`,
      };
      const s = await setup(host, library, {
        jobs: { slow: slow.executor, fast: fast.executor },
      });
      const run = await s.engine.start({
        process: s.hashes.get("Race") as string,
        actor: user,
        runId: "r1",
      });
      const end = await run.finished;
      await s.history.settled("r1");
      check(end.event === "next", `the run ends: ${json(end)}`);
      check(
        slow.calls.length >= 1 && slow.calls.every((c) => c.signal.aborted),
        "the slow job is aborted",
      );
      const record = await jobStore(s.runStore.files, "r1", "root").read("slow");
      check(record?.status === "cancelled", `the slow job's record: ${json(record)}`);
    },
  },
];
