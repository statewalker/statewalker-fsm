// The engine API spanning objects (statewalker/statewalker-root#770) against the in-process one:
// the engine-API scenarios on a federation in one process (conformance's federation.ts), each
// run in an engine of its own beside a directory's engine, as run objects are; and what only the
// federation does (where each call goes, its session ids).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { scenarios } from "../../src/conformance/index.ts";
import { CI_SCALE, filesRunStore } from "../../src/core/index.ts";
import {
  type EngineApi,
  federatedEngineApi,
  federatedSession,
  sessionOf,
} from "../../src/debug/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { timeoutOf } from "../scenario-timeouts.ts";

/** The scenarios of the engine API. */
const API =
  /^(engine API|Debug session|History|Timeline|Run control|Restart from here|Debug state|Host start|migration)/;

/**
 * The engine-API scenarios that do not run on the federation, each with why: they reach past the
 * API into the setup's one engine, store or history, or restart a host over the same store.
 */
const NOT_FEDERATED: Record<string, string> = {
  "engine API: a start's parameters are checked against the process's schema, its defaults filled in":
    "reads the run's variables from the setup's engine",
  "engine API: open a stopped run, paused, where a host that stopped left it":
    "restarts a host over the same run store",
  "engine API: open resumes a stopped run unpaused through the host's resume":
    "restarts a host over the same run store",
  "Debug state: breakpoints, the paused state and a Debug session survive a host restart":
    "restarts a host over the same run store",
  "Debug state: open with paused false continues a paused run, its breakpoints armed":
    "restarts a host over the same run store",
  "Debug state: a run a debugger let run opens running, its breakpoints armed":
    "restarts a host over the same run store",
  "Debug state: a run stopped at an event breakpoint goes on past it on another host":
    "restarts a host over the same run store",
  "Debug state: kept beside the run, in the run store, never in its history":
    "reads the setup's run store",
  "Debug state: each attach restores one of the actor's stored sessions, then a new one":
    "restarts a host over the same run store",
  "Host start: resumeRunning opens every running run it does not advance, skipping locked ones":
    "restarts a host over the same run store",
  "Restart from here: an alternative continues from a step; the original is unchanged":
    "Restart from here across objects comes with the host's restart",
  "Restart from here: a point inside a step's work branches from that step":
    "Restart from here across objects comes with the host's restart",
  "Restart from here: with recorded agents nothing is called; with live agents, the agents":
    "Restart from here across objects comes with the host's restart",
  "Restart from here: it needs run.restore, and a refusal is audited":
    "Restart from here across objects comes with the host's restart",
  "Restart from here: an alternative started paused waits for a debugger":
    "Restart from here across objects comes with the host's restart",
  "Restart from here: the jobs of a kind are copied when asked, or run again":
    "Restart from here across objects comes with the host's restart",
  "Debug session over webrun-rpc: each connection's actor has its own sessions":
    "Restart from here across objects comes with the host's restart",
  "migration: a live run whose migration fails to apply is resumed unchanged":
    "drives the setup's engine and history",
  "migration: a restore inside a migration's writes reads the run once migrated":
    "drives the setup's engine and history",
  "migration: a run at rest is released from memory and resumes from its checkpoint":
    "drives the setup's engine",
  "migration: scripts run in order, rename states, migrate data and keep drafts and timers":
    "drafts through the setup's engine",
  "migration: an open request whose draft the new schema refuses is withdrawn and asked again":
    "drafts through the setup's engine",
  "migration: undo is Restart from here at the step before it":
    "Restart from here across objects comes with the host's restart",
  "migration: an agent-written script applies only after a person approves it":
    "drives the setup's engine",
};

const apiScenarios = scenarios.filter((s) => API.test(s.name));

describe("federated engine API: the engine-API scenarios", () => {
  it("leaves out only scenarios of the engine API", () => {
    const names = new Set(apiScenarios.map((s) => s.name));
    expect(Object.keys(NOT_FEDERATED).filter((name) => !names.has(name))).toEqual([]);
  });
  for (const scenario of apiScenarios.filter((s) => !(s.name in NOT_FEDERATED))) {
    it(
      scenario.name,
      () =>
        scenario.run({
          bundler: nodeBundler(),
          runStore: () => filesRunStore(new MemFilesApi()),
          scale: CI_SCALE,
          federated: true,
        }),
      timeoutOf(scenario),
    );
  }
});

const alice = { kind: "person" as const, id: "alice" };

/** An engine API recording the calls made of it, by name, with their arguments. */
function recording(name: string, calls: string[]): EngineApi {
  return new Proxy({} as EngineApi, {
    get: (_, method: string) => {
      if (method === "watch") {
        return async function* (...args: unknown[]) {
          calls.push(`${name}.watch(${JSON.stringify(args.slice(1))})`);
          yield { type: "log" };
        };
      }
      return async (...args: unknown[]) => {
        calls.push(`${name}.${method}(${JSON.stringify(args.slice(1))})`);
        if (method === "attach" || method === "session" || method === "updateSession") {
          return { id: "s1", run: args[1] === "s1" ? "r1" : args[1] };
        }
        if (method === "runs") return [{ run: "r1", status: "running", live: false }];
        return { run: args[1] };
      };
    },
  });
}

describe("federated engine API: where each call goes", () => {
  const setup = () => {
    const calls: string[] = [];
    const objects: string[] = [];
    const api = federatedEngineApi({
      directory: recording("directory", calls),
      runOf: (run) => {
        objects.push(run);
        return recording(run, calls);
      },
      newRunId: () => "fresh",
    });
    return { api, calls, objects };
  };

  it("asks the directory what spans runs, and a run's object about its run", async () => {
    const { api, calls } = setup();
    await api.processes(alice);
    await api.definition(alice, "Linear");
    await api.definition(alice, "abc", { run: "r1" });
    await api.run(alice, "r1");
    await api.answer(
      alice,
      "r2",
      { instance: "root", state: "S", key: "k" },
      { action: "accept", value: { x: 1 } },
    );
    await api.cancel(alice, "r1");
    await api.query(alice, "r2", { query: "alive", at: "s" } as never);
    expect(calls).toEqual([
      "directory.processes([])",
      'directory.definition(["Linear"])',
      'r1.definition(["abc",{"run":"r1"}])',
      'r1.run(["r1"])',
      'r2.answer(["r2",{"instance":"root","state":"S","key":"k"},{"action":"accept","value":{"x":1}},null])',
      'r1.cancel(["r1",null])',
      'r2.query(["r2",{"query":"alive","at":"s"},null])',
    ]);
  });

  it("names a new run before its object starts it", async () => {
    const { api, calls, objects } = setup();
    await api.start(alice, { process: "Linear" });
    await api.start(alice, { process: "Linear", runId: "mine" });
    expect(objects).toEqual(["fresh", "mine"]);
    expect(calls).toEqual([
      'fresh.start([{"process":"Linear","runId":"fresh"}])',
      'mine.start([{"process":"Linear","runId":"mine"}])',
    ]);
  });

  it("refuses an id that is no run id before it names an object", async () => {
    const { api, objects } = setup();
    await expect(api.run(alice, "../r1")).rejects.toThrow(RangeError);
    await expect(api.start(alice, { process: "Linear", runId: "a/b" })).rejects.toMatchObject({
      name: "RunIdError",
    });
    expect(objects).toEqual([]);
  });

  it("gives a session an id naming its run, and finds the run's object by it", async () => {
    const { api, calls } = setup();
    const view = await api.attach(alice, "r1");
    expect(view.id).toBe(federatedSession("r1", "s1"));
    expect(sessionOf(view.id)).toEqual({ run: "r1", id: "s1" });
    await api.timeline(alice, view.id);
    await api.detach(alice, view.id);
    expect(calls.slice(1)).toEqual(['r1.timeline(["s1",null])', 'r1.detach(["s1"])']);
    await expect(api.session(alice, "s1")).rejects.toThrow(RangeError);
  });

  it("shows a running run as live: its object advances it", async () => {
    const { api } = setup();
    expect((await api.runs(alice)).map((r) => r.live)).toEqual([true]);
  });

  it("refuses Restart from here without the host's restart", async () => {
    const { api } = setup();
    await expect(api.restartFrom(alice, "r1", { at: "x" })).rejects.toThrow(/host's restart/);
  });

  it("binds an actor to every call", async () => {
    const { api, calls } = setup();
    for await (const _ of api.as(alice).watch("r1")) break;
    await api.as(alice).runTree("r1");
    await api.as(alice).instanceIndex("r1");
    expect(calls).toEqual([
      'r1.watch(["r1",null])',
      'r1.runTree(["r1",null])',
      'r1.instanceIndex(["r1",null])',
    ]);
  });
});
