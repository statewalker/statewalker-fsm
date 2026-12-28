// The worker of automation.workerd.test.ts: a run object whose agent port sends `call` steps to code
// (docs/automation/engine), with the log of calls in the object's own storage, and the outside systems behind a
// service of the test (OUT).
import {
  type Answer,
  type CallLog,
  createCalls,
  withOperations,
} from "../../docs/automation/engine/calls.ts";
import { type Connector, operationsOf } from "../../docs/automation/engine/operations.ts";
import { withStandard } from "../../docs/automation/engine/standard.ts";
import { createAgents, scriptedAdapter } from "../../src/agents/index.ts";
import { singleUserPolicy } from "../../src/core/index.ts";
import {
  type DurableObjectStateLike,
  type FetcherLike,
  RunDirectory,
  RunObject,
  type WorkerLoaderLike,
} from "../../src/durable-object/index.ts";

type Namespace = { idFromName(name: string): unknown; get(id: unknown): FetcherLike };
type Env = {
  RUN: Namespace;
  DIRECTORY: Namespace;
  LOADER: WorkerLoaderLike;
  OUT: { fetch(url: string, init: RequestInit): Promise<Response> };
  OPERATIONS: Connector[];
};
const me = { kind: "person" as const, id: "me" };
/** The key-value part of a Durable Object's storage. */
type KeyValue = {
  get(key: string): Promise<string | undefined>;
  put(key: string, value: string): Promise<void>;
};

export class FsmDirectory {
  readonly directory: RunDirectory;
  constructor(ctx: DurableObjectStateLike, env: Env) {
    this.directory = new RunDirectory(ctx, {
      policy: singleUserPolicy(me),
      actorOf: () => me,
      runObject: (run) => env.RUN.get(env.RUN.idFromName(run)),
      actorHeaders: () => ({}),
    });
  }
  fetch(request: Request) {
    return this.directory.fetch(request);
  }
}

export class FsmRun {
  readonly run: RunObject;
  constructor(ctx: DurableObjectStateLike, env: Env) {
    const kept = ctx.storage as unknown as KeyValue;
    const log: CallLog = {
      read: (name) => kept.get(`call:${name}`),
      write: (name, text) => kept.put(`call:${name}`, text),
    };
    const calls = createCalls({
      operations: operationsOf(env.OPERATIONS),
      log,
      pause: 5,
      transport: withStandard(async ({ operation, input, key }) => {
        const body = JSON.stringify({ operation, input, key });
        const response = await env.OUT.fetch("http://out/", { method: "POST", body });
        if (!response.ok) throw new Error(`the system answered with an error ${response.status}`);
        return (await response.json()) as Answer;
      }),
    });
    this.run = new RunObject(ctx, {
      policy: singleUserPolicy(me),
      loader: env.LOADER,
      directory: env.DIRECTORY.get(env.DIRECTORY.idFromName("directory")),
      actorOf: () => me,
      agents: () =>
        createAgents({
          adapters: { all: withOperations(scriptedAdapter({ standIns: {} }), calls) },
          default: "all",
        }),
    });
  }
  fetch(request: Request) {
    return this.run.fetch(request);
  }
  alarm() {
    return this.run.alarm();
  }
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const run = new URL(request.url).pathname.match(/^\/runs\/([^/]+)\//)?.[1];
    return run
      ? env.RUN.get(env.RUN.idFromName(run)).fetch(request)
      : env.DIRECTORY.get(env.DIRECTORY.idFromName("directory")).fetch(request);
  },
};
