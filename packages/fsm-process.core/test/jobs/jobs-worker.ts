// PROTOTYPE worker (statewalker-root#687, recorded jobs in workerd). `JobRun` is a run's Durable
// Object holding one instance's jobs on its SQLite store. It runs a long job ("an agent call",
// served by the SLOW binding, which the test holds) in one of two ways:
// - `inline`: the executor fetches SLOW from the object's own event (the object holds the call);
// - `outbound`: the executor hands the job to `JobRunner` (another object: a queue consumer, a
//   remote harness), which runs it from its alarm and writes the outcome back with POST /deliver.
import { sqlRunStore } from "../../src/durable-object/index.ts";
import { DEFERRED, type JobExecutor, Jobs, jobStore } from "../../src/jobs/index.ts";

type Stub = { fetch(request: Request | string, init?: RequestInit): Promise<Response> };
type Namespace = { idFromName(name: string): unknown; get(id: unknown): Stub };
type Env = { RUN: Namespace; RUNNER: Namespace; SLOW: Stub };
// biome-ignore lint/suspicious/noExplicitAny: workerd's DurableObjectState
type State = any;

const BOOT = () => crypto.randomUUID();

export class JobRun {
  private readonly boot = BOOT();
  private jobs?: Jobs;
  constructor(
    private readonly state: State,
    private readonly env: Env,
  ) {}

  private async load(mode: string, name: string): Promise<Jobs> {
    if (this.jobs) return this.jobs;
    const store = sqlRunStore(this.state.storage);
    const executors: Record<string, JobExecutor> = {
      agent:
        mode === "inline"
          ? {
              run: async (r) => (await this.env.SLOW.fetch(`http://slow/${r.key}`)).text(),
            }
          : {
              handoff: true,
              run: async (r, { started }) => {
                const runner = this.env.RUNNER.get(this.env.RUNNER.idFromName("runner"));
                await runner.fetch("http://runner/enqueue", {
                  method: "POST",
                  body: JSON.stringify({ run: name, key: r.key, digest: r.digest }),
                });
                await started("runner");
                return DEFERRED;
              },
            },
    };
    this.jobs = await Jobs.load({
      store: jobStore(store.files, "w1", "root"),
      executors,
      now: () => Date.now(),
    });
    return this.jobs;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const mode = url.searchParams.get("mode") ?? "outbound";
    const jobs = await this.load(mode, url.searchParams.get("run") ?? "w1");
    if (url.pathname === "/start") {
      const view = jobs.job(
        "draft",
        { kind: "agent", input: { prompt: "write" }, recovery: "fail" },
        { state: "Draft", visit: 1 },
      );
      return Response.json({ boot: this.boot, view });
    }
    if (url.pathname === "/deliver") {
      const { key, digest, outcome } = (await request.json()) as {
        key: string;
        digest: string;
        outcome: unknown;
      };
      const delivered = await jobs.complete(key, digest, { outcome });
      return Response.json({ delivered });
    }
    return Response.json({
      boot: this.boot,
      view: jobs.get("draft"),
      record: jobs.record("draft"),
    });
  }
}

/** Elsewhere: runs a job from its own alarm and writes the outcome back to the run's object. */
export class JobRunner {
  constructor(
    private readonly state: State,
    private readonly env: Env,
  ) {}

  async fetch(request: Request): Promise<Response> {
    const task = await request.json();
    await this.state.storage.put("task", task);
    await this.state.storage.setAlarm(Date.now());
    return new Response("queued");
  }

  async alarm(): Promise<void> {
    const task = (await this.state.storage.get("task")) as {
      run: string;
      key: string;
      digest: string;
    };
    if (!task) return;
    const outcome = await (await this.env.SLOW.fetch(`http://slow/${task.key}`)).text();
    const run = this.env.RUN.get(this.env.RUN.idFromName(task.run));
    await run.fetch("http://run/deliver", {
      method: "POST",
      body: JSON.stringify({ ...task, outcome }),
    });
    await this.state.storage.delete("task");
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const run = url.searchParams.get("run") ?? "w1";
    return env.RUN.get(env.RUN.idFromName(run)).fetch(request);
  },
};
