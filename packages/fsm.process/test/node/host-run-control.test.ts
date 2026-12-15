// A Node host resuming a run on its own (`open`, `resumeRuns`) restores the run's stored Run
// control as the engine API's `open` does: a run a debugger held opens paused, and its stored
// breakpoints are armed before anything commits (statewalker/statewalker-fsm#146).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { stepsLibrary } from "../../src/conformance/control-scenarios.ts";
import { debugStore } from "../../src/debug/index.ts";
import { buildLibrary, type RunControlState, singleUserPolicy } from "../../src/index.ts";
import { createNodeHost, type NodeHost, nodeBundler, nodeRunStore } from "../../src/node/index.ts";

const me = { kind: "person" as const, id: "me" };
const roots: string[] = [];
const hosts: NodeHost[] = [];
afterEach(async () => {
  for (const h of hosts.splice(0)) await h.close();
  for (const dir of roots.splice(0)) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

async function host(dir: string, options: { resumeRuns?: boolean } = {}) {
  const h = await createNodeHost({
    home: dir,
    actor: me,
    policy: singleUserPolicy(me),
    lease: { ttl: 1_000 },
    ...options,
  });
  hosts.push(h);
  return h;
}

/** A home with `Steps` published. */
async function home() {
  const dir = await mkdtemp(join(tmpdir(), "fsm-host-control-"));
  roots.push(dir);
  const built = await buildLibrary(stepsLibrary(), { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  const h = await host(dir);
  await h.publish(built.bundles);
  return { dir, h };
}

async function until<T>(read: () => Promise<T> | T, done: (value: T) => boolean): Promise<T> {
  for (let i = 0; i < 2000; i++) {
    const value = await read();
    if (done(value)) return value;
    await tick();
  }
  throw new Error("timed out");
}

const pathOf = (h: NodeHost, run: string) =>
  h.engine
    .handle(run)
    ?.snapshot()
    .find((s) => s.instance === "root");

/**
 * Leaves run `run` stopped at breakpoint `atB` (entering B) on a first host, which then closes:
 * resolves what the debugger saw.
 */
async function stoppedAtB(h: NodeHost, run: string): Promise<RunControlState> {
  const api = h.api.as(me);
  await api.start({ process: "Steps", runId: run, paused: true });
  await until(
    () => api.control(run),
    (s) => s.status === "paused" && s.held.length > 0,
  );
  await api.setBreakpoints(run, [{ id: "atB", kind: "state", state: "B" }]);
  await api.continue(run);
  const left = await until(
    () => api.control(run),
    (s) => s.stopped?.breakpoint === "atB" && s.held.length > 0,
  );
  await h.close();
  hosts.splice(hosts.indexOf(h), 1);
  return left;
}

/** Waits a while: a run that is not held moves on meanwhile. */
const quiet = () => new Promise((resolve) => setTimeout(resolve, 300));

describe("a Node host resuming a debugged run", { timeout: 30_000 }, () => {
  it("keeps a run a debugger paused at a breakpoint paused (resumeRuns)", async () => {
    const { dir, h } = await home();
    const left = await stoppedAtB(h, "p1");

    const next = await host(dir, { resumeRuns: true });
    const handle = next.engine.handle("p1");
    expect(handle?.control.isHeld).toBe(true);
    const before = JSON.stringify(pathOf(next, "p1"));
    await quiet();
    expect(JSON.stringify(pathOf(next, "p1"))).toBe(before);
    expect(next.engine.handle("p1")?.control.isHeld).toBe(true);

    const control = await next.api.as(me).control("p1");
    expect(control.status).toBe("paused");
    expect(control.stopped).toEqual(left.stopped);
    expect(control.breakpoints).toEqual(left.breakpoints);
  });

  it("keeps it paused when opened without `paused`, and lets it run with `paused: false`", async () => {
    const { dir, h } = await home();
    await stoppedAtB(h, "p2");

    const next = await host(dir);
    const opened = await next.open("p2");
    expect(opened.handle.control.isHeld).toBe(true);
    await quiet();
    expect(opened.handle.control.isHeld).toBe(true);
    await next.close();
    hosts.splice(hosts.indexOf(next), 1);

    const third = await host(dir);
    const running = await third.open("p2", { paused: false });
    expect(await running.handle.finished).toMatchObject({ status: "completed" });
  });

  it("stops a run at a breakpoint stored for a later state", async () => {
    const { dir, h } = await home();
    const api = h.api.as(me);
    await api.start({ process: "Steps", runId: "b1", paused: true });
    await until(
      () => api.control("b1"),
      (s) => s.status === "paused" && s.held.length > 0,
    );
    await api.setBreakpoints("b1", [{ id: "atB", kind: "state", state: "B" }]);
    await h.close();
    hosts.splice(hosts.indexOf(h), 1);
    // The debugger let the run go (its breakpoints stay), and its host stopped before B.
    const store = debugStore(nodeRunStore(dir).files);
    const stored = await store.readControl("b1");
    expect(stored?.breakpoints.map((b) => b.id)).toEqual(["atB"]);
    const { layout: _, stopped: __, ...rest } = stored as NonNullable<typeof stored>;
    await store.writeControl({ ...rest, paused: false });

    const next = await host(dir, { resumeRuns: true });
    const handle = next.engine.handle("b1");
    expect(handle).toBeDefined();
    let ended = false;
    handle?.finished.then(() => {
      ended = true;
    });
    await until(
      () => ended || !!handle?.control.isHeld,
      (v) => v,
    );
    expect(ended).toBe(false);
    const control = await next.api.as(me).control("b1");
    expect(control.stopped?.breakpoint).toBe("atB");
    const root = pathOf(next, "b1");
    expect(root?.status === "running" && root.machine.path).toEqual([
      "Steps",
      "Main",
      "Inner",
      "B",
    ]);
  });
});
