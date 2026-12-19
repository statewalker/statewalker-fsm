// The conformance scenarios as a Workflow on CellB (statewalker/statewalker-root#884), test-only.
// CellB (a git dependency pinned at cellb.dev 7ab9010, after statewalker/cellb.dev#494) runs
// workerd's own Workflows engine; it runs the project in this process, so the Workflow's `run()`
// calls the scenario's code put on globalThis. Time is the test's: CellB's runtime gets a manual
// clock, and `Date` (which the engine reads) follows it.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { vi } from "vitest";
import type { WorkflowStepEvent } from "../../../src/workflows/index.ts";
import type { Observed, Scenario } from "../scenarios.ts";

type CellbNode = {
  loadNodeProject(
    dir: string,
    host: Record<string, unknown>,
  ): Promise<{ runtime: { fetch(r: Request): Promise<Response>; close(): Promise<void> } }>;
  nodeSqliteOpener(dir?: string): unknown;
};

// The git package ships its build (dist/) while its `exports` name its sources: import the build.
const cellb = (await import(
  new URL("../../../node_modules/@statewalker/cellb/dist/node.js", import.meta.url).href
)) as CellbNode;

const PROJECT = new URL(".", import.meta.url).pathname;

/**
 * CellB's clock (its `Clock` port), moved only by `advance`; `Date` follows it. Between timers it
 * waits for CellB to be quiet (`quiet`), however slow the machine.
 */
class ManualClock {
  quiet: () => Promise<void> = settle;
  #timers = new Map<number, { at: number; fn: () => void }>();
  #id = 0;
  constructor(public t: number) {
    vi.setSystemTime(t);
  }
  now() {
    return this.t;
  }
  setTimeout(fn: () => void, ms: number) {
    const id = ++this.#id;
    this.#timers.set(id, { at: this.t + Math.max(0, ms), fn });
    return id;
  }
  clearTimeout(handle: unknown) {
    this.#timers.delete(handle as number);
  }
  #set(t: number) {
    this.t = t;
    vi.setSystemTime(t);
  }
  /** The armed timers, as a comparable text. */
  get armed(): string {
    return [...this.#timers.values()]
      .map((x) => x.at)
      .sort()
      .join(",");
  }
  async advance(ms: number) {
    const end = this.t + ms;
    for (;;) {
      await this.quiet();
      const next = [...this.#timers]
        .filter(([, x]) => x.at <= end)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      this.#timers.delete(next[0]);
      this.#set(Math.max(this.t, next[1].at));
      next[1].fn();
    }
    this.#set(end);
    await this.quiet();
  }
}

const settle = async () => {
  for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r));
};

/** The scenario as a Workflow instance on CellB, from `start` on the test's clock. */
export async function onCellb(s: Scenario, start: number): Promise<Observed> {
  (globalThis as { __fsmConformanceScenario?: unknown }).__fsmConformanceScenario = s.code;
  const clock = new ManualClock(start);
  const { runtime } = await cellb.loadNodeProject(PROJECT, {
    openSql: cellb.nodeSqliteOpener(),
    files: new MemFilesApi(),
    clock,
    hibernateAfterMs: false,
  });
  const call = async (path: string, body?: unknown) => {
    const response = await runtime.fetch(
      new Request(`http://cellb.test${path}`, {
        method: body === undefined ? "GET" : "POST",
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    );
    if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`);
    return response.json();
  };
  /** The instance's state as far as the test can see it: its event count and the armed timers. */
  const seen = async () =>
    `${((await call("/count?id=i1")) as { count: number }).count}|${clock.armed}`;
  // Quiet: nothing changed over three rounds of real time (CellB's storage and RPC run on it).
  clock.quiet = async () => {
    let last = "";
    for (let stable = 0, round = 0; stable < 3 && round < 200; round++) {
      await settle();
      await new Promise((r) => setTimeout(r, 10));
      const now = await seen();
      stable = now === last ? stable + 1 : 0;
      last = now;
    }
  };
  try {
    await call("/create?id=i1", s.params ?? {});
    await clock.quiet();
    await s.drive({
      advance: (ms) => clock.advance(ms),
      send: async (type, payload) => {
        await call("/event?id=i1", { type, payload });
        await clock.quiet();
      },
    });
    await clock.quiet();
    const { status, output, error } = (await call("/status?id=i1")) as Observed;
    // Its feed ends only at a final event: an instance still live would block the read.
    if (!["complete", "errored", "terminated"].includes(status)) {
      throw new Error(`the instance did not finish: ${status}`);
    }
    const events = (await call("/events?id=i1")) as Array<Record<string, unknown>>;
    const steps = events
      .map(({ instanceId: _i, eventId: _e, timestamp: _t, ...rest }) => rest as WorkflowStepEvent)
      .filter((e) => /^(step|attempt|sleep|wait)_/.test(e.type));
    return {
      status,
      ...(status === "complete" ? { output } : {}),
      ...(error ? { error } : {}),
      steps,
    };
  } finally {
    await runtime.close();
  }
}
