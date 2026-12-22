// Engine API scenarios: programs inspecting and controlling runs through the engine API, every
// call carrying an actor checked against the access policy (statewalker/statewalker-root#661).
import { webrunVcs } from "../adapters/vcs/index.ts";
import { connectEngineApi, serveEngineApi } from "../adapters/wire/index.ts";
import {
  type AccessPolicy,
  type Act,
  type Actor,
  type AgentStates,
  type AuditRecord,
  type Clock,
  createEngine,
  type Engine,
  filesProcessLibrary,
  type JobExecutor,
  manualClock,
  type ProcessLoader,
  type RunStore,
} from "../core/index.ts";
import {
  createEngineApi,
  type EngineApi,
  type EngineApiEvent,
  type EngineApiOptions,
} from "../debug/index.ts";
import { buildLibrary, type ProcessBundle } from "../definitions/index.ts";
import { type ArchiveStore, createHistory, type History } from "../history/index.ts";
import { chartLibrary, stepsLibrary } from "./control-scenarios.ts";
import { linearLibrary } from "./engine-scenarios.ts";
import { localFederation } from "./federation.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { fanLibrary } from "./spawn-scenarios.ts";
import { check, json } from "./util.ts";

const START = Date.UTC(2026, 0, 1);

export const alice: Actor = { kind: "person", id: "alice" };
export const bob: Actor = { kind: "person", id: "bob" };

/** A policy granting each actor (by id) the listed acts; `*` grants every act. */
export function grantsPolicy(grants: Record<string, Array<Act | "*">>): AccessPolicy {
  return {
    can: (actor, act) => {
      const acts = grants[actor.id] ?? [];
      return acts.includes("*") || acts.includes(act) || acts.includes(act.split(":")[0] as Act);
    },
    hasRole: () => false,
  };
}

export type ApiSetup = {
  api: EngineApi;
  engine: Engine;
  runStore: RunStore;
  history: History;
  bundles: ProcessBundle[];
  /** The bundles of each later version of the library (`versions`), built but not published. */
  versions: ProcessBundle[][];
  clock: ReturnType<typeof manualClock>;
  /** What the host's audit received. */
  audit: { refused: AuditRecord[]; accepted: AuditRecord[] };
};

/** An engine with history over the host's run store, its process library, and the engine API. */
export async function apiSetup(
  host: ScenarioHost,
  files: Record<string, string>,
  policy: AccessPolicy = grantsPolicy({ alice: ["*"] }),
  options: {
    agents?: (history: History) => AgentStates;
    /** The run store (another host's, to take its runs over); the host's new one when absent. */
    runStore?: RunStore;
    /** The host's resume over the setup's history (taking a lease); `history.resume` when absent. */
    resume?: (history: History) => NonNullable<EngineApiOptions["resume"]>;
    /** The host's job executors, by kind. */
    jobs?: Record<string, JobExecutor>;
    /** Later versions of the library, each built on its own (a process changed since). */
    versions?: Array<Record<string, string>>;
    /** The host's migration agent (statewalker-root#663). */
    migrationAgent?: EngineApiOptions["migrationAgent"];
    /** The host's archive store (`archive`, `reload`); none when absent. */
    archive?: ArchiveStore;
  } = {},
): Promise<ApiSetup> {
  const built = await buildLibrary(files, { bundler: host.bundler });
  check(built.valid, `the library must build: ${json(built.issues)}`);
  const versions: ProcessBundle[][] = [];
  for (const version of options.versions ?? []) {
    const later = await buildLibrary(version, { bundler: host.bundler });
    check(later.valid, `a later version must build: ${json(later.issues)}`);
    versions.push(later.bundles);
  }
  const runStore = options.runStore ?? (await host.runStore());
  const clock = manualClock(START);
  const library = filesProcessLibrary(runStore.files);
  const audit = { refused: [] as AuditRecord[], accepted: [] as AuditRecord[] };
  // The host's loader when it has one (workerd cannot import code); the library's otherwise.
  const loader =
    host.loader?.(
      new Map([...built.bundles, ...versions.flat()].map((b) => [b.manifest.hash, b])),
    ) ?? library.loader;
  const engines = (
    store: RunStore,
    engineClock: Clock,
    recordAudit = false,
    wrap: (loader: ProcessLoader) => ProcessLoader = (l) => l,
  ) => {
    const made = createHistory(store, {
      vcs: webrunVcs({ reflog: false }),
      ...(options.archive ? { archive: options.archive } : {}),
    });
    const madeEngine = createEngine({
      runStore: store,
      clock: engineClock,
      loader: wrap(loader),
      policy,
      ...(recordAudit
        ? {
            audit: {
              refused: (record: AuditRecord) => void audit.refused.push(record),
              accepted: (record: AuditRecord) => void audit.accepted.push(record),
            },
          }
        : {}),
      extensions: [made.extension],
      ...(options.agents ? { agents: options.agents(made) } : {}),
      ...(options.jobs ? { jobs: options.jobs } : {}),
    });
    return { engine: madeEngine, history: made };
  };
  const { engine, history } = engines(runStore, clock, true);
  if (host.federated) {
    // The setup's engine is the directory's; each run gets an engine of its own (federation.ts).
    const { api } = localFederation({
      directory: { engine, history },
      library,
      runStore: host.runStore,
      engineOf: (store) => engines(store, clock, true),
      ...(options.resume ? { resume: options.resume } : {}),
    });
    return { api, engine, runStore, history, bundles: built.bundles, versions, clock, audit };
  }
  // Checked in the replay-everything mode when the host asks (as `setup` does).
  host.replay?.attach(engine, {
    runStore,
    history,
    clock,
    copyStore: host.runStore,
    engines: (store, engineClock, wrap) => engines(store, engineClock, false, wrap),
  });
  const api = createEngineApi({
    engine,
    history,
    library,
    ...(options.resume ? { resume: options.resume(history) } : {}),
    ...(options.migrationAgent ? { migrationAgent: options.migrationAgent } : {}),
  });
  return { api, engine, runStore, history, bundles: built.bundles, versions, clock, audit };
}

/** Waits (macrotask turns) until `ready()` holds. */
export async function until(ready: () => boolean | Promise<boolean>, what: string) {
  for (let i = 0; i < 2000; i++) {
    if (await ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error(`timed out waiting for ${what}`);
}

/** A process whose parameters require `who` and give `windowMs` a default. */
function leaveLibrary() {
  return chartLibrary(
    "Leave",
    {
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "done", ""],
      ],
      states: [{ key: "Wait", events: { done: "Done." } }],
    },
    {
      // Never proposes: the run waits, so its variables can be read.
      "triggers/wait.ts": `import { observe } from "@statewalker/fsm.process/triggers";\nexport const Wait = observe({ watch: [] }, () => undefined);\n`,
    },
    {
      parameters: {
        type: "object",
        required: ["who"],
        properties: {
          who: { type: "string" },
          windowMs: { type: "integer", default: 900000 },
        },
      },
    },
  );
}

async function refusedWith(promise: Promise<unknown>, name: string) {
  try {
    await promise;
  } catch (error) {
    check((error as Error).name === name, `expected ${name}, got ${error}`);
    return;
  }
  check(false, `expected ${name}, but it was accepted`);
}

export const apiScenarios: Scenario[] = [
  {
    name: "engine API: publish, start by name, then read the run and its history",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, linearLibrary());
      const published = await api.publish(alice, bundles);
      check(published.added.length === 1, `one bundle is added: ${json(published)}`);
      const processes = await api.processes(alice);
      check(
        processes.length === 1 && processes[0].name === "Linear",
        `the library lists Linear: ${json(processes)}`,
      );
      const started = await api.start(alice, { process: "Linear", runId: "r1" });
      check(started.run === "r1" && started.owner.id === "alice", `started: ${json(started)}`);
      await until(async () => (await api.run(alice, "r1")).status === "completed", "the end");
      const page = await api.history(alice, "r1");
      const kinds = page.entries.map((e) => `${e.instance}:${e.type}`);
      check(
        json(kinds) ===
          json([
            "root:start",
            "root:step",
            "root:outputs",
            "root:write",
            "root:step",
            "root:step",
            "root:end",
          ]),
        `the run's history: ${json(kinds)}`,
      );
      const since = page.entries[3].stamp;
      const later = await api.history(alice, "r1", { since, limit: 2 });
      check(
        json(later.entries.map((e) => e.type)) === json(["step", "step"]) &&
          later.next === later.entries[1].stamp,
        `entries after a stamp, a window of 2: ${json(later)}`,
      );
      const runs = await api.runs(alice, { status: "completed" });
      check(runs.length === 1 && runs[0].run === "r1", `the completed runs: ${json(runs)}`);
    },
  },
  {
    name: "engine API: publishing adds versions by hash and never removes one",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, linearLibrary());
      await api.publish(alice, bundles);
      const v1 = bundles[0].manifest.hash;
      const changed = linearLibrary();
      changed["Linear/process.json"] = changed["Linear/process.json"].replace(
        "Draft, then review.",
        "Draft, then review it.",
      );
      const rebuilt = await buildLibrary(changed, { bundler: host.bundler });
      const v2 = rebuilt.bundles[0].manifest.hash;
      check(v1 !== v2, "the change makes a new version");
      check(
        json((await api.publish(alice, rebuilt.bundles)).added) === json([v2]),
        "the new version is added",
      );
      check(
        json((await api.publish(alice, bundles)).added) === json([]),
        "publishing a published hash adds nothing",
      );
      const [entry] = await api.processes(alice);
      check(
        entry.hashes.includes(v1) && entry.hashes.includes(v2),
        `both versions stay published: ${json(entry)}`,
      );
      const old = await api.start(alice, { process: v1, runId: "old" });
      check(old.hash === v1, `a run of the old version starts by its hash: ${json(old)}`);
      await until(async () => (await api.run(alice, "old")).status === "completed", "the end");
    },
  },
  {
    name: "engine API: a refused start throws, goes to the host's audit and starts nothing",
    replay: false,
    // Not in the replay mode: the start is refused: no run, no checkpoint.
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["run.read"] });
      const { api, bundles, audit } = await apiSetup(host, linearLibrary(), policy);
      await api.publish(alice, bundles);
      await refusedWith(api.start(bob, { process: "Linear", runId: "r1" }), "AccessDeniedError");
      check(
        audit.refused.length === 1 &&
          audit.refused[0].act === "process.start" &&
          audit.refused[0].actor.id === "bob" &&
          audit.refused[0].target.process === "Linear",
        `the refusal is audited: ${json(audit.refused)}`,
      );
      check((await api.runs(alice)).length === 0, "no run was started");
      await refusedWith(api.publish(bob, bundles), "AccessDeniedError");
      check(audit.refused[1]?.act === "process.publish", `audited: ${json(audit.refused)}`);
    },
  },
  {
    name: "engine API: a start's parameters are checked against the process's schema, its defaults filled in",
    replay: false,
    // Not in the replay mode: the first start is refused: no run, no checkpoint.
    async run(host) {
      const { api, bundles, engine } = await apiSetup(host, leaveLibrary());
      await api.publish(alice, bundles);
      // statewalker-fsm#218: a start without a required parameter ran.
      await refusedWith(api.start(alice, { process: "Leave", runId: "r1" }), "ParametersError");
      await refusedWith(
        api.start(alice, { process: "Leave", runId: "r1", parameters: { who: 1 } }),
        "ParametersError",
      );
      check((await api.runs(alice)).length === 0, "no run was started");
      await api.start(alice, { process: "Leave", runId: "r2", parameters: { who: "ann" } });
      const root = engine.snapshot("r2")?.find((i) => i.instance === "root");
      // statewalker-fsm#309: a default the start did not give was not applied.
      check(
        json(root?.variables) === json({ who: "ann", windowMs: 900000 }),
        `the run starts with the schema's default: ${json(root?.variables)}`,
      );
    },
  },
  {
    name: "engine API: an instance's files, now and at a stamp of the history",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, linearLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Linear", runId: "r1" });
      await until(async () => (await api.run(alice, "r1")).status === "completed", "the end");
      check(
        json(await api.files(alice, "r1", "root")) === json(["draft.md"]),
        "the instance's files are listed",
      );
      const text = await api.readFile(alice, "r1", "root", "draft.md");
      check(text?.startsWith("# Draft") === true, `the file reads: ${json(text)}`);
      const start = (await api.history(alice, "r1")).entries[0].stamp;
      check(
        (await api.readFile(alice, "r1", "root", "draft.md", { at: start })) === undefined,
        "at the start, the file did not exist yet",
      );
    },
  },
  {
    name: "engine API: cancel and terminate need their acts, and end the run",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["run.read"] });
      const { api, bundles, audit } = await apiSetup(host, stepsLibrary(), policy);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      await api.start(alice, { process: "Steps", runId: "r2", paused: true });
      await refusedWith(api.cancel(bob, "r1"), "AccessDeniedError");
      await refusedWith(api.terminate(bob, "r2"), "AccessDeniedError");
      check(
        json(audit.refused.map((r) => [r.act, r.target.run])) ===
          json([
            ["run.cancel", "r1"],
            ["run.terminate", "r2"],
          ]),
        `both refusals are audited: ${json(audit.refused)}`,
      );
      const cancelled = await api.cancel(alice, "r1");
      const terminated = await api.terminate(alice, "r2");
      check(
        cancelled.status === "cancelled" && terminated.status === "terminated",
        `the runs ended: ${json([cancelled, terminated])}`,
      );
    },
  },
  {
    name: "engine API: watch streams a run's events and its Run control, until the run ends",
    replay: true,
    async run(host) {
      const { api, bundles } = await apiSetup(host, stepsLibrary());
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      const events: EngineApiEvent[] = [];
      const watching = (async () => {
        for await (const event of api.watch(alice, "r1")) events.push(event);
      })();
      await until(() => events.some((e) => e.type === "control"), "a Run control event");
      await api.continue(alice, "r1");
      await watching;
      const steps = events.flatMap((e) => (e.type === "step" ? [e.event] : []));
      check(json(steps) === json(["go", "a", "b", "fin"]), `the steps streamed: ${json(steps)}`);
      const last = events[events.length - 1];
      check(
        last.type === "instance.ended" && last.instance === "root",
        `the stream ends with the run: ${json(last)}`,
      );
    },
  },
  {
    name: "engine API: each act is checked, and each refusal goes to the host's audit",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"] });
      const { api, bundles, audit } = await apiSetup(host, stepsLibrary(), policy);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      const address = { instance: "root", state: "Prep", key: "none" };
      const write = { action: "accept" as const, value: {} };
      const calls: Array<[Act, () => Promise<unknown>]> = [
        ["process.publish", () => api.publish(bob, bundles)],
        ["process.start", () => api.start(bob, { process: "Steps" })],
        ["run.read", () => api.run(bob, "r1")],
        ["run.read", () => api.history(bob, "r1")],
        ["run.read", () => api.instances(bob, "r1")],
        ["run.read", () => api.files(bob, "r1", "root")],
        ["run.read", () => api.readFile(bob, "r1", "root", "x")],
        ["run.read", () => api.stateData(bob, "r1")],
        ["run.answer", () => api.answer(bob, "r1", address, write)],
        ["run.debug", () => api.control(bob, "r1")],
        ["run.control", () => api.pause(bob, "r1")],
        ["run.control", () => api.continue(bob, "r1")],
        ["run.control", () => api.step(bob, "r1")],
        ["run.control", () => api.setBreakpoints(bob, "r1", [])],
        ["run.change", () => api.force(bob, "r1", { event: "go" })],
        ["run.change", () => api.fireNow(bob, "r1", { timer: "x" })],
        ["run.change", () => api.move(bob, "r1", { path: ["Steps"] })],
        ["run.change", () => api.edit(bob, "r1", { variables: { set: { x: 1 } } })],
        ["run.change", () => api.answer(bob, "r1", address, write, { as: alice })],
        ["run.cancel", () => api.cancel(bob, "r1")],
        ["run.terminate", () => api.terminate(bob, "r1")],
      ];
      for (const [act, call] of calls) {
        const before = audit.refused.length;
        try {
          await call();
          check(false, `${act}: bob's call was accepted`);
        } catch (error) {
          check(
            (error as Error).name === "AccessDeniedError",
            `${act}: refused with ${(error as Error).name}: ${(error as Error).message}`,
          );
        }
        const record = audit.refused[before];
        check(
          audit.refused.length === before + 1 && record.act === act && record.actor.id === "bob",
          `${act}: one refusal audited, got ${json(audit.refused.slice(before))}`,
        );
      }
      const watched = api.watch(bob, "r1")[Symbol.asyncIterator]();
      await refusedWith(watched.next(), "AccessDeniedError");
      check((await api.run(alice, "r1")).status === "running", "bob changed nothing");
      await api.terminate(alice, "r1");
    },
  },
  {
    name: "engine API over webrun-rpc: the connection's actor makes every call",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["run.read", "run.debug"] });
      const { api, bundles } = await apiSetup(host, stepsLibrary(), policy);
      await api.publish(alice, bundles);
      const connect = (actor: Actor) => {
        const { port1, port2 } = new MessageChannel();
        const stop = serveEngineApi(port2, api, actor);
        const client = connectEngineApi(port1);
        return {
          client,
          close: () => {
            stop();
            port1.close();
            port2.close();
          },
        };
      };
      const asAlice = connect(alice);
      const asBob = connect(bob);
      try {
        const started = await asAlice.client.start({ process: "Steps", runId: "r1", paused: true });
        check(started.owner.id === "alice", `started as alice: ${json(started)}`);
        await refusedWith(asBob.client.pause("r1"), "AccessDeniedError");
        check((await asBob.client.run("r1")).run === "r1", "bob reads the run");
        const events: EngineApiEvent[] = [];
        const watching = (async () => {
          for await (const event of asBob.client.watch("r1")) events.push(event);
        })();
        await until(() => events.some((e) => e.type === "control"), "the first event");
        await asAlice.client.continue("r1");
        await watching;
        check(
          events.some((e) => e.type === "instance.ended"),
          `bob saw the run end: ${json(events.map((e) => e.type))}`,
        );
      } finally {
        asAlice.close();
        asBob.close();
      }
    },
  },
  {
    name: "engine API: an instance or run id that leaves its folder is refused",
    replay: true,
    async run(host) {
      const policy: AccessPolicy = {
        can: (actor, _act, target) =>
          actor.id === "bob" || (actor.id === "alice" && (!target.run || target.run === "A")),
        hasRole: () => false,
      };
      const { api, bundles } = await apiSetup(host, linearLibrary(), policy);
      await api.publish(bob, bundles);
      await api.start(bob, { process: "Linear", runId: "B" });
      await api.start(alice, { process: "Linear", runId: "A" });
      for (const run of ["A", "B"]) {
        await until(async () => (await api.run(bob, run)).status === "completed", "the end");
      }
      const outside = "../../B/instances/root";
      await refusedWith(api.readFile(alice, "A", outside, "draft.md"), "RangeError");
      await refusedWith(api.files(alice, "A", outside), "RangeError");
      await refusedWith(api.history(alice, "A", { instance: outside }), "RangeError");
      await refusedWith(api.run(alice, "A/../B"), "RangeError");
      await refusedWith(
        api.readFile(alice, "A", "root", "../../../B/instances/root/data/draft.md"),
        "RangeError",
      );
    },
  },
  {
    name: "engine API: a start never reuses the id of an existing run",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["process.start", "run.read"], bob: ["*"] });
      const { api, bundles } = await apiSetup(host, linearLibrary(), policy);
      await api.publish(bob, bundles);
      await api.start(bob, { process: "Linear", runId: "B" });
      await until(async () => (await api.run(bob, "B")).status === "completed", "the end");
      const before = (await api.history(bob, "B")).entries.length;
      await refusedWith(api.start(alice, { process: "Linear", runId: "B" }), "RunIdError");
      await refusedWith(
        api.start(alice, { process: "Linear", runId: "A/../../runs/B" }),
        "RunIdError",
      );
      // Two starts of one new id at once: exactly one wins.
      const both = await Promise.allSettled([
        api.start(bob, { process: "Linear", runId: "C" }),
        api.start(bob, { process: "Linear", runId: "C" }),
      ]);
      check(
        both.filter((r) => r.status === "fulfilled").length === 1 &&
          both.some((r) => r.status === "rejected" && (r.reason as Error).name === "RunIdError"),
        `one of two parallel starts of C is refused: ${json(both.map((r) => r.status))}`,
      );
      await until(async () => (await api.run(bob, "C")).status === "completed", "C's end");
      const after = await api.run(bob, "B");
      check(
        after.owner.id === "bob" &&
          after.status === "completed" &&
          (await api.history(bob, "B")).entries.length === before,
        `run B is untouched: ${json(after)}`,
      );
    },
  },
  {
    name: "engine API: watch streams Run control to an actor who may debug the run's process",
    replay: true,
    async run(host) {
      const policy: AccessPolicy = {
        can: (actor, act, target) =>
          actor.id === "alice" ||
          (act === "run.read" || act === "run.debug" ? target.process === "Steps" : false),
        hasRole: () => false,
      };
      const { api, bundles } = await apiSetup(host, stepsLibrary(), policy);
      await api.publish(alice, bundles);
      await api.start(alice, { process: "Steps", runId: "r1", paused: true });
      const events: EngineApiEvent[] = [];
      const watching = (async () => {
        for await (const event of api.watch(bob, "r1")) events.push(event);
      })();
      await until(() => events.some((e) => e.type === "control"), "a Run control event for bob");
      await api.continue(alice, "r1");
      await watching;
    },
  },
  {
    name: "engine API: open a stopped run, paused, where a host that stopped left it",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["run.read"] });
      const first = await apiSetup(host, fanLibrary(), policy);
      await first.api.publish(alice, first.bundles);
      await first.api.start(alice, {
        process: "Fan",
        runId: "r1",
        paused: true,
        parameters: { items: ["a", "b"] },
      });
      // The run rests: the root spread to its children, whose proposals are held.
      await first.history.settled("r1");
      // The first host stops (it advances nothing more); a second one opens the run.
      const second = await apiSetup(host, fanLibrary(), policy, { runStore: first.runStore });
      const before = await second.api.run(alice, "r1");
      check(!before.live && before.status === "running", `not live yet: ${json(before)}`);
      await refusedWith(second.api.open(bob, "r1", { paused: true }), "AccessDeniedError");
      check(!second.engine.handle("r1"), "a refused open resumes nothing");
      const opened = await second.api.open(alice, "r1", { paused: true });
      check(opened.live && opened.status === "running", `opened: ${json(opened)}`);
      // statewalker/statewalker-fsm#118, point 3: right after open, every instance has its path.
      const paths = (await second.api.instances(alice, "r1")).map((i) => [
        i.instance,
        i.status,
        i.machine.path,
      ]);
      check(
        json(paths) ===
          json([
            ["root", "running", ["Fan", "Spread"]],
            ["root.1", "running", ["Child", "Work"]],
            ["root.2", "running", ["Child", "Work"]],
          ]),
        `the instances right after open: ${json(paths)}`,
      );
      await second.history.settled("r1");
      const control = await second.api.control(alice, "r1");
      check(
        control.status === "paused" && control.held.length > 0,
        `it is paused, its proposals held: ${json(control)}`,
      );
      // Opening it again gives the live run.
      check((await second.api.open(alice, "r1")).live, "a second open finds it live");
      await second.api.continue(alice, "r1");
      await until(async () => (await second.api.run(alice, "r1")).status === "completed", "end");
      await refusedWith(second.api.open(alice, "r1"), "RangeError");
    },
  },
  {
    name: "engine API: open resumes a stopped run unpaused through the host's resume",
    replay: true,
    async run(host) {
      const first = await apiSetup(host, linearLibrary());
      await first.api.publish(alice, first.bundles);
      await first.api.start(alice, { process: "Linear", runId: "r1", paused: true });
      await first.history.settled("r1");
      const second = await apiSetup(host, linearLibrary(), undefined, {
        runStore: first.runStore,
      });
      const hosted: string[] = [];
      const api = createEngineApi({
        engine: second.engine,
        history: second.history,
        resume: async (actor, run, { paused, prepare }) => {
          hosted.push(`${actor.id}:${run}:${paused === true}`);
          await prepare();
          return second.history.resume(run, { paused: paused === true });
        },
      });
      // It was started paused: without `paused: false`, open would keep it paused (#118).
      await api.open(alice, "r1", { paused: false });
      check(json(hosted) === json(["alice:r1:false"]), `the host's resume: ${json(hosted)}`);
      await until(async () => (await api.run(alice, "r1")).status === "completed", "the end");
    },
  },
];
