// Recorded jobs (statewalker-root#696): a handler requests a job with `ctx.job`, the engine starts
// it once through the host's executor and records it under the instance's jobs folder, and a
// trigger observes its outcome as `job:<key>`. A crash between start and outcome follows the job's
// recovery policy; the exit of the visit that requested a pending job cancels it.
import { type JobExecutor, jobStore } from "../core/index.ts";
import { readEntries, setup, user } from "./engine-scenarios.ts";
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

/** `Pair` sends two notifications, one per state: `n1` in `First`, then `n2` in `Second`. */
export function pairLibrary() {
  const state = (key: string, next: string) => ({
    key,
    description: `Send ${key}.`,
    outcome: "Sent.",
    outputs: { variables: [{ name: key, description: "The message id." }] },
    events: { [next]: "Sent." },
  });
  const trigger = (key: string, job: string, event: string) =>
    `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const ${key} = observe({ watch: ["job:${job}"] }, (d) => {\n  const job = d.get("job:${job}") as any;\n  return job?.status === "done" ? { event: "${event}", assign: { ${key}: job.outcome } } : undefined;\n});\n`;
  return {
    "Pair/process.json": file({ name: "Pair", version: 1, description: "Two notifications." }),
    "Pair/process.fsm.json": file({
      key: "Pair",
      description: "Send two notifications.",
      outcome: "Both are sent.",
      transitions: [
        ["", "*", "First"],
        ["First", "next", "Second"],
        ["Second", "done", ""],
      ],
      states: [state("First", "next"), state("Second", "done")],
    }),
    "Pair/handlers/main/first.ts": `export function First(ctx: any) {\n  ctx.job("n1", { kind: "notify", input: { to: "ann" } });\n}\n`,
    "Pair/handlers/main/second.ts": `export function Second(ctx: any) {\n  ctx.job("n2", { kind: "notify", input: { to: "bob" } });\n}\n`,
    "Pair/triggers/first.ts": trigger("First", "n1", "next"),
    "Pair/triggers/second.ts": trigger("Second", "n2", "done"),
  };
}

/**
 * `Peek`: its one leaf requests a job and keeps what the handler read of it in `seen`; it waits
 * for the form `go`, which the scenario never answers, so a reload runs the handler again.
 */
function peekLibrary() {
  return {
    "Peek/process.json": file({ name: "Peek", version: 1, description: "Read a job's view." }),
    "Peek/process.fsm.json": file({
      key: "Peek",
      description: "Read a job's view.",
      outcome: "Read.",
      transitions: [
        ["", "*", "Look"],
        ["Look", "go", ""],
      ],
      states: [
        {
          key: "Look",
          description: "Request a job and read it.",
          outcome: "Read.",
          outputs: { variables: [{ name: "seen", description: "The job's view, as read." }] },
          events: { go: "Go on." },
          asks: { go: { kind: "approval", message: "Go on?" } },
        },
      ],
    }),
    "Peek/handlers/main/look.ts": [
      `export function Look(ctx: any) {`,
      `  ctx.variables.seen = ctx.job("n", { kind: "notify", input: { to: "ann" } });`,
      `  ctx.form("go");`,
      `}`,
      ``,
    ].join("\n"),
    "Peek/triggers/look.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Look = observe({ watch: ["form:go"] }, (d) => ((d.get("form:go") as any)?.status === "answered" ? "go" : undefined));`,
      ``,
    ].join("\n"),
  };
}

export const jobScenarios: Scenario[] = [
  {
    name: "jobs: a handler reads its job's view, and its recorded outcome once run again",
    replay: false,
    // Not in the replay mode: its handler copies the job's view into a variable, which differs
    // by when the handler ran: what the mode fails (the handler shows the engine's behaviour,
    // not the authoring rule).
    async run(host) {
      const effect = counting();
      const s = await setup(host, peekLibrary(), { jobs: { notify: effect.executor } });
      const run = await s.engine.start({
        process: s.hashes.get("Peek") as string,
        actor: user,
        runId: "r1",
      });
      const root = () => run.snapshot().find((i) => i.instance === "root");
      for (let i = 0; i < 100 && !effect.calls.length; i++) {
        await new Promise((r) => setTimeout(r, 2));
      }
      await s.history.settled("r1");
      check(
        json(root()?.variables.seen) === json({ status: "pending" }),
        `the first run reads it pending: ${json(root()?.variables)}`,
      );
      // A new engine over the same store runs the handler again: the job is recorded done.
      const again = counting();
      const second = s.another({ jobs: { notify: again.executor } });
      const resumed = await second.history.resume("r1");
      await second.history.settled("r1");
      const seen = resumed.snapshot().find((i) => i.instance === "root")?.variables.seen;
      check(
        json(seen) === json({ status: "done", outcome: "msg-ann" }),
        `the handler run again reads its outcome: ${json(seen)}`,
      );
      check(again.calls.length === 0, `the job is not run again: ${again.calls.length}`);
    },
  },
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
    replay: false,
    // Not in the replay mode: it holds a job of recovery `fail` in flight; any reload there is
    // the crash it tests, which fails the job.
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
    replay: true,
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
  {
    name: "jobs: an alternative inherits the jobs ended before its point; later ones run again, or are copied when recorded",
    replay: false,
    // Not in the replay mode: it counts the calls of the host's executor, which the reloads (in
    // their copies) call too.
    async run(host) {
      const effect = counting();
      const s = await setup(host, pairLibrary(), { jobs: { notify: effect.executor } });
      const run = await s.engine.start({
        process: s.hashes.get("Pair") as string,
        actor: user,
        runId: "r1",
      });
      check((await run.finished).event === "done", "the original ends");
      await s.history.settled("r1");
      const sent = () => effect.calls.map((c) => (c.input as { to: string }).to);
      check(json(sent()) === json(["ann", "bob"]), `the original's calls: ${json(sent())}`);
      const steps: Array<{ stamp: string; event: string }> = [];
      for await (const e of s.history.entries("r1", "root")) {
        if (e.type === "step") steps.push({ stamp: e.stamp, event: e.event });
      }
      const entered = steps.find((e) => e.event === "") as { stamp: string };
      const second = steps.find((e) => e.event === "next") as { stamp: string };
      const alternative = async (alt: string, at: string, jobs?: Record<string, "recorded">) => {
        effect.calls.length = 0;
        await s.history.alternative({ run: "r1", at, alt, owner: user, ...(jobs ? { jobs } : {}) });
        const resumed = await s.history.resume(alt);
        check((await resumed.finished).event === "done", `${alt} ends`);
        await s.history.settled(alt);
        return sent();
      };
      // From Second's entry: n1 ended before the point (inherited), n2 runs again.
      const a = await alternative("a1", second.stamp);
      check(json(a) === json(["bob"]), `a1 sends only n2 again: ${json(a)}`);
      // From First's entry, live: n1 was under way at the point, so it runs again too.
      const b = await alternative("a2", entered.stamp);
      check(json(b) === json(["ann", "bob"]), `a2 sends both again: ${json(b)}`);
      // From First's entry, recorded: the original's outcomes are copied, nothing is sent.
      const c = await alternative("a3", entered.stamp, { notify: "recorded" });
      check(json(c) === json([]), `a3 sends nothing: ${json(c)}`);
      const entries = await readEntries(s.history, "a3");
      check(entries.length > 0, "a3 has its history");
    },
  },
];
