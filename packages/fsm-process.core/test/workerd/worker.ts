// The test worker run in workerd by harness.ts. `PortHarness` is a Durable Object that runs one
// port suite test inside the object (each test in its own object, named by the test), with the
// object's storage as the adapters' storage.

import { MemFilesApi } from "@statewalker/webrun-files-mem";
import {
  clockSuite,
  type PortSuite,
  processLoaderSuite,
  runLockSuite,
  scenarios,
} from "../../src/conformance/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import type { Bundler } from "../../src/definitions/index.ts";
import {
  type AlarmClock,
  alarmClock,
  type DurableObjectStateLike,
  durableObjectRunLock,
  type WorkerLoaderLike,
  workerLoaderProcessLoader,
} from "../../src/durable-object/index.ts";

type Env = {
  HARNESS: DurableObjectNamespaceLike;
  LOADER: WorkerLoaderLike;
  BUNDLER: { fetch(url: string, init: RequestInit): Promise<Response> };
};
type DurableObjectNamespaceLike = {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(request: Request): Promise<Response> };
};

/** The build's bundler: the Node test runner's esbuild, through the BUNDLER service binding. */
export function serviceBundler(env: Env): Bundler {
  return async (input) => {
    const response = await env.BUNDLER.fetch("http://bundler/", {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (response.ok) return response.text();
    const { message, problems } = (await response.json()) as {
      message: string;
      problems?: unknown;
    };
    throw Object.assign(new Error(message), { problems });
  };
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const errorText = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}\n${error.stack ?? ""}` : String(error);

export class PortHarness {
  readonly state: DurableObjectStateLike;
  readonly env: Env;
  clock?: AlarmClock;

  constructor(state: DurableObjectStateLike, env: Env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const { suite, test } = (await request.json()) as { suite: string; test: string };
    try {
      if (suite === "scenario") await this.scenario(test);
      else await this.run(suite, test);
      return Response.json({ ok: true });
    } catch (error) {
      return Response.json({ ok: false, error: errorText(error) });
    }
  }

  /** Runs one engine scenario in this object, at a tenth of its size. */
  async scenario(name: string): Promise<void> {
    const scenario = scenarios.find((s) => s.name === name);
    if (!scenario) throw new Error(`no scenario "${name}"`);
    await scenario.run({
      bundler: serviceBundler(this.env),
      runStore: () => filesRunStore(new MemFilesApi()),
      loader: (bundles) =>
        workerLoaderProcessLoader({
          loader: this.env.LOADER,
          source: async (hash) => bundles.get(hash),
        }),
      scale: 0.1,
    });
  }

  async alarm(): Promise<void> {
    this.clock?.fire();
  }

  private async run(suite: string, name: string): Promise<void> {
    const find = <S>(s: PortSuite<S>) => {
      const found = s.tests.find((t) => t.name === name);
      if (!found) throw new Error(`no test "${name}" in the ${s.port} suite`);
      return found;
    };
    switch (suite) {
      case "clock": {
        this.clock = alarmClock(this.state.storage);
        return find(clockSuite).run({ clock: this.clock, advance: (ms) => wait(ms + 20) });
      }
      case "run lock":
        return find(runLockSuite).run({ lock: () => durableObjectRunLock(this.state), wait });
      case "process loader":
        return find(processLoaderSuite).run({
          bundler: serviceBundler(this.env),
          loader: (bundles) =>
            workerLoaderProcessLoader({
              loader: this.env.LOADER,
              source: async (hash) => bundles.get(hash),
            }),
        });
      default:
        throw new Error(`unknown suite ${suite}`);
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const body = await request.text();
    if (url.pathname === "/port" || url.pathname === "/scenario") {
      const { test } = JSON.parse(body) as { test: string };
      const stub = env.HARNESS.get(env.HARNESS.idFromName(test));
      return stub.fetch(new Request("http://harness/", { method: "POST", body }));
    }
    return new Response("not found", { status: 404 });
  },
};
