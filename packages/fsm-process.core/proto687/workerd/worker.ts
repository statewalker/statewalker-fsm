// PROTOTYPE (#687, triggers). A Durable Object per run: the KV on its SQLite, trigger code in a
// Worker Loader isolate. Every event (fetch or alarm) builds the engine if the object is new
// (evicted, restarted) and re-arms from data (`load`) before it does anything else.
import { DurableObject, RpcTarget } from "cloudflare:workers";
import { type Evaluator, TriggerEngine } from "../engine.ts";
import type { KvPort } from "../kv.ts";
import { listData, readData } from "../run-data.ts";
import { readEvents } from "../trigger-records.ts";
import type { EvalInput, EvalResult, TriggerDef } from "../triggers.ts";
import { type StorageLike, sqlKv } from "./sql-kv.ts";

type Isolate = {
  describe(): Promise<Record<string, { kind: TriggerDef["kind"]; watch?: string[] }>>;
  evaluate(name: string, input: EvalInput, reader?: unknown): Promise<EvalResult>;
};
type Env = {
  RUN: { idFromName(n: string): unknown; get(id: unknown): { fetch(r: Request): Promise<Response> } };
  LOADER: { get(id: string, code: () => unknown): { getEntrypoint(): unknown } };
  ISOLATE_CODE: string;
};

class Reader extends RpcTarget {
  constructor(
    private kv: KvPort,
    private count: () => void,
  ) {
    super();
  }
  get(key: string) {
    this.count();
    return readData(this.kv, key);
  }
  list(folder: string) {
    this.count();
    return listData(this.kv, folder);
  }
}

// The workerd process's id (a restart gives a new one), made on first use.
let INSTANCE: string | undefined;

export class TriggerRun extends DurableObject<Env> {
  engine?: TriggerEngine;
  kv: KvPort;
  rpc = { evaluate: 0, reads: 0 };
  readonly instance = crypto.randomUUID();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.kv = sqlKv(ctx.storage as unknown as StorageLike);
  }

  private async ready(): Promise<TriggerEngine> {
    if (this.engine) return this.engine;
    const isolate = this.env.LOADER.get("triggers-v1", () => ({
      compatibilityDate: "2025-09-01",
      mainModule: "isolate.js",
      modules: { "isolate.js": this.env.ISOLATE_CODE },
      globalOutbound: null,
    })).getEntrypoint() as Isolate;
    this.rpc.evaluate++;
    const described = await isolate.describe();
    const evaluator: Evaluator = {
      def: (name) => described[name] as TriggerDef,
      evaluate: (name, input) => {
        this.rpc.evaluate++;
        const { reader, ...plain } = input;
        // A declared trigger gets a snapshot and no stub; a tracked one a reader stub.
        return isolate.evaluate(name, plain, reader ? new Reader(this.kv, () => this.rpc.reads++) : undefined);
      },
    };
    const engine = new TriggerEngine({
      kv: this.kv,
      evaluator,
      now: () => Date.now(),
      setAlarm: (t) => {
        if (t === undefined) void this.ctx.storage.deleteAlarm();
        else void this.ctx.storage.setAlarm(t);
      },
    });
    await engine.load();
    this.engine = engine;
    return engine;
  }

  async alarm() {
    await (await this.ready()).tick();
  }

  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    const body = (await request.json()) as Record<string, never>;
    const fresh = !this.engine;
    const engine = await this.ready();
    if (path === "/arm") await engine.arm(body.leaf, 1, body.triggers, body.extra);
    else if (path === "/write") await engine.write(body.changes);
    else if (path === "/poke") await engine.tick();
    const events = await readEvents(this.kv);
    return Response.json({
      fresh,
      instance: this.instance,
      isolate: (INSTANCE ??= crypto.randomUUID()),
      armed: engine.size,
      events: events.map((e) => ({ id: e.id, ...e.proposal })),
      rpc: this.rpc,
      evaluations: engine.stats.evaluations,
    });
  }
}

export default {
  async fetch(request: Request, env: Env) {
    const name = new URL(request.url).searchParams.get("run") ?? "run";
    return env.RUN.get(env.RUN.idFromName(name)).fetch(request);
  },
};
