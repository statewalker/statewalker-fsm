// The test worker run in workerd by harness.ts. `PortHarness` is a Durable Object that runs one
// port suite test inside the object (each test in its own object, named by the test), with the
// object's storage as the adapters' storage.
import { clockSuite, type PortSuite, runLockSuite } from "../../src/conformance/index.ts";
import {
  type AlarmClock,
  alarmClock,
  type DurableObjectStateLike,
  durableObjectRunLock,
} from "../../src/durable-object/index.ts";

type Env = { HARNESS: DurableObjectNamespaceLike };
type DurableObjectNamespaceLike = {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(request: Request): Promise<Response> };
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const errorText = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}\n${error.stack ?? ""}` : String(error);

export class PortHarness {
  readonly state: DurableObjectStateLike;
  clock?: AlarmClock;

  constructor(state: DurableObjectStateLike, _env: Env) {
    this.state = state;
  }

  async fetch(request: Request): Promise<Response> {
    const { suite, test } = (await request.json()) as { suite: string; test: string };
    try {
      await this.run(suite, test);
      return Response.json({ ok: true });
    } catch (error) {
      return Response.json({ ok: false, error: errorText(error) });
    }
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
      default:
        throw new Error(`unknown suite ${suite}`);
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const body = await request.text();
    if (url.pathname === "/port") {
      const { test } = JSON.parse(body) as { test: string };
      const stub = env.HARNESS.get(env.HARNESS.idFromName(test));
      return stub.fetch(new Request("http://harness/", { method: "POST", body }));
    }
    return new Response("not found", { status: 404 });
  },
};
