// PROTOTYPE harness (statewalker-root#687, recorded jobs): the smallest engine of the re-run model
// that jobs need, NOT a proposal of the state API (other prototypes cover it). A leaf state has an
// idempotent handler and an observation trigger, both re-run on entry and on every job change; each
// leaf entry is a checkpoint; a crash drops everything in memory, and `Host.open` reloads from the
// store. Jobs are declared either by `ctx.job` in the handler (style A) or in the chart (`jobs`,
// `agent`: style B, started by the engine on entry).
import type { RunFiles } from "../../src/core/index.ts";
import {
  DEFERRED,
  type JobExecutor,
  type JobRequest,
  Jobs,
  type JobView,
  jobStore,
  type SpawnPort,
  spawnExecutor,
} from "../../src/jobs/index.ts";

export type Ctx = {
  state: string;
  visit: number;
  variables: Record<string, unknown>;
  /** Style A: requests a job (idempotent), never awaits it. */
  job(key: string, request: JobRequest): JobView;
  jobs: { get(key: string): JobView | undefined };
};

export type StateDef = {
  handler?(ctx: Ctx): void;
  observe?(ctx: Ctx): string | undefined;
  /** Style B: jobs the engine starts on entry, keyed `<state>.<name>`; input from the data. */
  jobs?: Record<string, (variables: Record<string, unknown>) => JobRequest>;
  /** An agent state: a style-B job of kind `agent`; its outputs land in the variables. */
  agent?: {
    prompt(variables: Record<string, unknown>): string;
    outputs: string[];
    recovery?: JobRequest["recovery"];
  };
  /** Event → next state; `#end` ends the instance. */
  on: Record<string, string>;
};

export type ProcessDef = { initial: string; states: Record<string, StateDef> };

type Checkpoint = {
  process: string;
  state: string;
  visit: number;
  variables: Record<string, unknown>;
  ended?: string;
  parent?: { instance: string; key: string; digest: string };
};

const enc = new TextEncoder();
const dec = new TextDecoder();
async function readJson<T>(files: RunFiles, path: string): Promise<T | undefined> {
  if (!(await files.exists(path))) return undefined;
  let s = "";
  for await (const b of files.read(path)) s += dec.decode(b, { stream: true });
  return JSON.parse(s + dec.decode()) as T;
}
const writeJson = (files: RunFiles, path: string, value: unknown) =>
  files.write(path, [enc.encode(JSON.stringify(value))]);

export type HostOptions = {
  files: RunFiles;
  run: string;
  processes: Record<string, ProcessDef>;
  executors: Record<string, JobExecutor>;
  now?(): number;
};

class InstanceRt {
  handlerRuns = 0;
  jobs!: Jobs;
  private chain: Promise<void> = Promise.resolve();
  constructor(
    readonly host: Host,
    readonly id: string,
    public cp: Checkpoint,
  ) {}

  get def(): StateDef {
    return this.host.options.processes[this.cp.process].states[this.cp.state];
  }

  ctx(): Ctx {
    const by = { state: this.cp.state, visit: this.cp.visit };
    return {
      state: this.cp.state,
      visit: this.cp.visit,
      variables: this.cp.variables,
      job: (key, request) => this.jobs.job(key, request, by),
      jobs: { get: (key) => this.jobs.get(key) },
    };
  }

  /** Schedules a re-run of the current state's handler and trigger (serialized). */
  evaluate(): Promise<void> {
    this.chain = this.chain.then(() => this.evaluateNow());
    return this.chain;
  }

  private async evaluateNow(): Promise<void> {
    while (!this.cp.ended && !this.host.crashed) {
      const def = this.def;
      const ctx = this.ctx();
      this.handlerRuns++;
      def.handler?.(ctx);
      for (const [name, build] of Object.entries(def.jobs ?? {})) {
        ctx.job(`${this.cp.state}.${name}`, build(this.cp.variables));
      }
      let event = def.observe?.(ctx);
      if (def.agent) {
        const key = `${this.cp.state}.agent`;
        const outputs = {
          type: "object",
          properties: Object.fromEntries(def.agent.outputs.map((o) => [o, {}])),
        };
        const job = ctx.job(key, {
          kind: "agent",
          input: { prompt: def.agent.prompt(this.cp.variables), outputs },
          ...(def.agent.recovery ? { recovery: def.agent.recovery } : {}),
        });
        if (job.status === "done") {
          const result = job.outcome as { outputs: Record<string, unknown> };
          for (const o of def.agent.outputs) this.cp.variables[o] = result.outputs[o];
          event ??= "done";
        } else if (job.status === "failed") event ??= "failed";
      }
      if (!event) return;
      const next = def.on[event];
      if (!next) throw new Error(`${this.cp.state} has no transition for ${event}`);
      if (next === "#end") {
        this.cp.ended = event;
        await this.host.checkpoint(this);
        await this.host.childEnded(this);
        return;
      }
      this.cp.state = next;
      this.cp.visit = (this.host.visits.get(`${this.id}/${next}`) ?? 0) + 1;
      this.host.visits.set(`${this.id}/${next}`, this.cp.visit);
      await this.host.checkpoint(this); // a leaf entry is a checkpoint
    }
  }
}

export class Host {
  readonly instances = new Map<string, InstanceRt>();
  readonly visits = new Map<string, number>();
  crashed = false;
  checkpoints = 0;
  private counter = 0;
  constructor(readonly options: HostOptions) {}

  private cpPath = (id: string) => `/runs/${this.options.run}/instances/${id}/checkpoint.json`;

  static async start(
    options: HostOptions,
    process: string,
    variables: Record<string, unknown> = {},
  ) {
    const host = new Host(options);
    const p = options.processes[process];
    await host.create("root", { process, state: p.initial, visit: 1, variables });
    await host.settle();
    return host;
  }

  /** Reloads every instance of the run from the store, as a new host after a crash. */
  static async open(options: HostOptions): Promise<Host> {
    const host = new Host(options);
    const folder = `/runs/${options.run}/instances`;
    const ids: string[] = [];
    for await (const e of options.files.list(folder)) if (e.kind === "directory") ids.push(e.name);
    for (const id of ids) {
      const cp = await readJson<Checkpoint>(options.files, host.cpPath(id));
      if (!cp) continue;
      host.counter = Math.max(host.counter, Number(id.split(".").pop()) || 0);
      await host.attach(id, cp);
    }
    for (const rt of host.instances.values()) void rt.evaluate();
    await host.settle();
    return host;
  }

  get(id = "root"): InstanceRt {
    return this.instances.get(id) as InstanceRt;
  }

  async checkpoint(rt: InstanceRt) {
    this.checkpoints++;
    await writeJson(this.options.files, this.cpPath(rt.id), rt.cp);
  }

  private async attach(id: string, cp: Checkpoint): Promise<InstanceRt> {
    const rt = new InstanceRt(this, id, cp);
    this.visits.set(`${id}/${cp.state}`, cp.visit);
    this.instances.set(id, rt);
    const port: SpawnPort = {
      allocate: () => `${id}.${++this.counter}`,
      create: async (child, process, parameters) => {
        if (await this.options.files.exists(this.cpPath(child))) return; // exactly once per id
        const p = this.options.processes[process];
        const key = this.spawnKeys.get(child) as { key: string; digest: string };
        await this.create(child, {
          process,
          state: p.initial,
          visit: 1,
          variables: { ...parameters },
          parent: { instance: id, ...key },
        });
      },
      status: async (child) => {
        const c = await readJson<Checkpoint>(this.options.files, this.cpPath(child));
        if (!c) return "absent";
        return c.ended ? { ended: c.ended, status: "completed" } : "running";
      },
    };
    const spawn = spawnExecutor(port);
    rt.jobs = await Jobs.load({
      store: jobStore(this.options.files, this.options.run, id),
      executors: {
        ...this.options.executors,
        spawn: {
          // The harness needs the job key of the child it creates (to deliver its end).
          run: (record, ctx) => {
            return spawn.run(record, {
              ...ctx,
              started: async (handle) => {
                this.spawnKeys.set(handle as string, { key: record.key, digest: record.digest });
                await ctx.started(handle);
              },
            });
          },
          probe: spawn.probe,
        },
      },
      now: this.options.now ?? (() => 0),
      onChange: () => {
        if (rt.jobs) void rt.evaluate();
      },
    });
    return rt;
  }

  private spawnKeys = new Map<string, { key: string; digest: string }>();
  childCreates = 0;

  private async create(id: string, cp: Checkpoint) {
    this.childCreates += id === "root" ? 0 : 1;
    await writeJson(this.options.files, this.cpPath(id), cp);
    const rt = await this.attach(id, cp);
    void rt.evaluate();
  }

  /** A child ended: its end is delivered to the parent's spawn job as its outcome. */
  async childEnded(rt: InstanceRt) {
    const parent = rt.cp.parent && this.instances.get(rt.cp.parent.instance);
    if (!parent || !rt.cp.parent) return;
    await parent.jobs.complete(rt.cp.parent.key, rt.cp.parent.digest, {
      outcome: { child: rt.id, ended: rt.cp.ended, status: "completed" },
    });
  }

  /** Lets evaluations and quick effects run (an effect held by a test stays pending). */
  async settle(rounds = 20) {
    for (let i = 0; i < rounds; i++) {
      await Promise.all([...this.instances.values()].map((rt) => rt.evaluate()));
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  /** Drops everything in memory: in-host effects are abandoned, nothing more is recorded. */
  crash() {
    this.crashed = true;
    for (const rt of this.instances.values()) rt.jobs.abandon();
  }
}

export { DEFERRED };
