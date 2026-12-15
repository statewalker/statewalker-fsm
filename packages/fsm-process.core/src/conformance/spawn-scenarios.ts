// Spawn scenarios: a parent fans out to child instances and joins them, children exchange data
// through the run's shared data, limits and failing children are routed by the parent's chart,
// and a run with children restores and resumes.
import {
  type EngineLimits,
  jobPath,
  jobStore,
  type RunFiles,
  type RunStore,
  runFilePath,
  runFolder,
  utf8Text,
} from "../core/index.ts";
import type { HistoryEntry } from "../history/index.ts";
import { readEntries, setup, user } from "./engine-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * `Fan` spawns one `Child` per item of its `items` variable (with `{ prefix }`), joins them and
 * ends; a failing child is routed to `Recover` when `recover` is set. A child counts itself in
 * the shared `count.txt` (a versioned write, retried when stale), writes `results/<item>.txt` to
 * the shared data and `out.txt` to its own folder; the item `bad` makes it fail.
 */
export function fanLibrary(
  options: {
    recover?: boolean;
    limits?: EngineLimits;
    childName?: string;
    /** The default of a `mark` parameter the child declares (statewalker-fsm#309). */
    childMarkDefault?: string;
  } = {},
) {
  const recover = options.recover ?? true;
  return {
    "Fan/process.json": file({
      name: "Fan",
      version: 1,
      description: "Fan out to children and join them.",
      ...(options.limits ? { limits: options.limits } : {}),
    }),
    "Fan/process.fsm.json": file({
      key: "Fan",
      description: "Fan out, then join.",
      outcome: "Every child ended.",
      transitions: [
        ["", "*", "Spread"],
        ["Spread", "joined", ""],
        ...(recover ? [["Spread", "childFailed", "Recover"]] : []),
        ...(recover ? [["Recover", "recovered", ""]] : []),
        ["*", "failed", "Failed"],
        ["Failed", "failed", ""],
      ],
      states: [
        {
          key: "Spread",
          description: "Spawn a child per item and wait for all of them.",
          outcome: "Every child completed.",
          spawns: ["Child"],
          outputs: { variables: [{ name: "joined", description: "Every child completed." }] },
          events: { joined: "Every child completed." },
        },
        ...(recover
          ? [
              {
                key: "Recover",
                description: "Note the failed child.",
                outcome: "The failure is noted.",
                events: { recovered: "The failure is noted." },
              },
            ]
          : []),
        {
          key: "Failed",
          description: "End failed.",
          outcome: "The run failed.",
          events: { failed: "The run failed." },
        },
      ],
    }),
    "Fan/handlers/main/spread.ts": [
      `export async function Spread(ctx: any) {`,
      `  const name = ctx.variables.child ?? ${JSON.stringify(options.childName ?? "Child")};`,
      `  (ctx.variables.items ?? []).forEach((item: unknown, i: number) => {`,
      `    ctx.spawn("child-" + i, { process: name, parameters: { prefix: ctx.variables.prefix ?? "r" }, item });`,
      `  });`,
      `}`,
      ``,
    ].join("\n"),
    "Fan/triggers/spread.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Spread = observe({ watch: ["child:*"] }, (d) => {`,
      `  const kids = d.list("child:").map((c) => d.get("child:" + c.name) as any);`,
      `  const joined = kids.length > 0 && kids.every((k) => k.status === "completed");`,
      `  return joined ? { event: "joined", assign: { joined: true } } : undefined;`,
      `});`,
      `export const Failed = observe({ watch: [] }, () => "failed");`,
      ``,
    ].join("\n"),
    ...(recover
      ? {
          "Fan/triggers/recover.ts": `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Recover = observe({ watch: [] }, () => "recovered");\n`,
        }
      : {}),
    "Child/process.json": file({
      name: "Child",
      version: 1,
      description: "Work on one item.",
      parameters: {
        type: "object",
        properties: {
          prefix: { type: "string" },
          ...(options.childMarkDefault !== undefined
            ? { mark: { type: "string", default: options.childMarkDefault } }
            : {}),
        },
        required: ["prefix"],
      },
    }),
    "Child/process.fsm.json": file({
      key: "Child",
      description: "Work on one item.",
      outcome: "The item is done.",
      transitions: [
        ["", "*", "Work"],
        ["Work", "done", ""],
        ["Work", "failed", ""],
      ],
      states: [
        {
          key: "Work",
          description: "Work on the item.",
          outcome: "The result is in the shared data.",
          outputs: { files: [{ path: "out.txt", description: "The item." }] },
          events: { done: "The result is written." },
        },
      ],
    }),
    "Child/triggers/work.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Work = observe({ watch: ["file:/out.txt"] }, (d) =>`,
      `  d.get("file:/out.txt") !== undefined ? "done" : undefined,`,
      `);`,
      ``,
    ].join("\n"),
    "Child/handlers/main/work.ts": [
      `export async function Work(ctx: any) {`,
      `  if (ctx.item === "bad") throw new Error("a bad item");`,
      `  await ctx.files.write("out.txt", String(ctx.item));`,
      `  for (;;) {`,
      `    const current = await ctx.shared.read("count.txt");`,
      `    const next = String(Number(current?.content ?? 0) + 1);`,
      `    try {`,
      `      await ctx.shared.write("count.txt", next, { version: current?.version });`,
      `      break;`,
      `    } catch (error: any) {`,
      `      if (error?.code !== "stale") throw error;`,
      `    }`,
      `  }`,
      `  const result = await ctx.shared.read(\`results/\${ctx.item}.txt\`);`,
      `  await ctx.shared.write(\`results/\${ctx.item}.txt\`, \`\${ctx.variables.prefix}:\${ctx.item}\`, {`,
      `    version: result?.version,`,
      `  });`,
      `}`,
      ``,
    ].join("\n"),
  };
}

async function readStore(host: Awaited<ReturnType<typeof setup>>, path: string) {
  const files = host.runStore.files;
  if (!(await files.exists(path))) return undefined;
  return utf8Text(files.read(path));
}

async function startFan(
  host: ScenarioHost,
  variables: Record<string, unknown>,
  options: Parameters<typeof fanLibrary>[0] & {
    hostLimits?: EngineLimits;
    store?: (store: RunStore) => RunStore;
  } = {},
) {
  const s = await setup(host, fanLibrary(options), {
    limits: options.hostLimits,
    ...(options.store ? { store: options.store } : {}),
  });
  const started = await s.engine.start({
    process: s.hashes.get("Fan") as string,
    actor: user,
    parameters: variables,
    runId: "r1",
  });
  // The root may end while children it spawned still run (until a spawning state's exit cancels
  // them): `finished` here waits for the whole run tree, and the commit of its last entries.
  const finished = started.finished.then(async (end) => {
    await s.history.settled("r1");
    return end;
  });
  return { ...s, run: { ...started, finished } };
}

/**
 * The run store with its writes under `prefix` failing the way a file system refuses a name past
 * its limit (statewalker-fsm#216): every write, the job's failure record included.
 */
function refusingWrites(prefix: string) {
  const refuse = (path: string) =>
    Object.assign(new Error(`ENAMETOOLONG: name too long, open '${path}'`), {
      code: "ENAMETOOLONG",
    });
  // A proxy: a store's files may carry more than RunFiles declares (`mkdir` for git).
  const refusing = <T extends object>(target: T, names: string[]): T =>
    new Proxy(target, {
      get(t, name, receiver) {
        const value = Reflect.get(t, name, receiver);
        if (typeof value !== "function") return value;
        if (!names.includes(name as string)) return value.bind(t);
        return (path: string, ...rest: unknown[]) =>
          path.startsWith(prefix) ? Promise.reject(refuse(path)) : value.call(t, path, ...rest);
      },
    });
  return (store: RunStore): RunStore =>
    refusing({ ...store, files: refusing(store.files, ["write", "mkdir"]) }, ["append"]);
}

/** Resolves with the promise, or fails the scenario after `ms`: a hang is a failure here. */
async function within<T>(promise: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what}: still pending after ${ms} ms`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** The `failed` steps of an instance, with their facts. */
async function failures(history: Awaited<ReturnType<typeof setup>>["history"], instance: string) {
  return (await readEntries(history, "r1", instance)).filter(
    (e) => e.type === "step" && (e.event === "failed" || e.event === "childFailed"),
  );
}

/**
 * `Early` spawns a slow `Late` child and ends without waiting for it: its handler spawns and notes
 * it in `spawned`, which its trigger observes; with `returns` the trigger proposes `done` at once,
 * assigning `spawned` itself.
 */
function earlyLibrary(options: { returns?: boolean } = {}) {
  return {
    "Early/process.json": file({ name: "Early", version: 1, description: "End early." }),
    "Early/process.fsm.json": file({
      key: "Early",
      description: "Spawn a child and end at once.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Go"],
        ["Go", "done", ""],
      ],
      states: [
        {
          key: "Go",
          description: "Spawn, then end.",
          outcome: "Done.",
          spawns: ["Late"],
          outputs: { variables: [{ name: "spawned", description: "The child is spawned." }] },
          events: { done: "The child is spawned." },
        },
      ],
    }),
    "Early/handlers/main/go.ts": options.returns
      ? `export async function Go(ctx: any) {\n  ctx.spawn("late", { process: "Late" });\n}\n`
      : `export async function Go(ctx: any) {\n  ctx.spawn("late", { process: "Late" });\n  ctx.variables.spawned = true;\n}\n`,
    // The child exists once it is listed: the root ends only then (an exit before the child is
    // created cancels its spawn, and no child is created).
    "Early/triggers/go.ts": options.returns
      ? `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Go = observe({ watch: ["child:*"] }, (d) =>\n  d.list("child:").length ? { event: "done", assign: { spawned: true } } : undefined,\n);\n`
      : `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Go = observe({ watch: ["var:spawned", "child:*"] }, (d) =>\n  d.get("var:spawned") && d.list("child:").length ? "done" : undefined,\n);\n`,
    "Late/process.json": file({ name: "Late", version: 1, description: "End late." }),
    "Late/process.fsm.json": file({
      key: "Late",
      description: "Wait, write, end.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "done", ""],
      ],
      states: [
        {
          key: "Wait",
          description: "Wait a moment.",
          outcome: "Done.",
          outputs: { variables: [{ name: "waited", description: "It waited." }] },
          events: { done: "Waited." },
        },
      ],
    }),
    "Late/triggers/wait.ts": `export const Wait = { watch: [], observe: () => undefined };\n`,
    "Late/handlers/main/wait.ts": [
      `export async function Wait(ctx: any) {`,
      // Its handler works on after its state exits (it waits forever): its write is refused.
      `  await new Promise(() => {});`,
      `  await ctx.shared.write("late.txt", "late");`,
      `}`,
      ``,
    ].join("\n"),
  };
}

/**
 * A run store whose writes below `/instances/<instance>/` hang while `hang(instance)` is set: a
 * host that dies there never records them.
 */
function hangingStore(store: RunStore) {
  let blocked: string | undefined;
  const stuck = (path: string) => blocked !== undefined && path.includes(`/instances/${blocked}/`);
  const never = new Promise<never>(() => {});
  // Every other method of the store's files (a FilesApi's mkdir, stats) passes through.
  const files = new Proxy(store.files, {
    get(target, name, receiver) {
      if (name === "write") {
        return (path: string, content: Parameters<RunFiles["write"]>[1]) =>
          stuck(path) ? never : target.write(path, content);
      }
      const value = Reflect.get(target, name, receiver);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });

  const append = store.append?.bind(store);
  return {
    store: {
      files,
      ...(append
        ? {
            append: (path: string, bytes: Uint8Array) =>
              stuck(path) ? never : append(path, bytes),
          }
        : {}),
    } as RunStore,
    hang(instance: string | undefined) {
      blocked = instance;
    },
  };
}

/**
 * `Loop` enters `Spread` again and again: each visit spawns a `Kid` under a key, and its trigger
 * enters `Spread` again (`again`) until `rounds` visits, then ends once the last spawn's child
 * ended. `sameKey` uses one key for every visit; `waitForChild` re-enters only once the visit's
 * child exists.
 */
function loopLibrary(options: { sameKey: boolean; waitForChild: boolean; rounds: number }) {
  const key = options.sameKey ? `"c"` : `"c" + ctx.visit`;
  const job = options.sameKey ? `"job:c"` : `"job:c" + d.get("state:visit")`;
  return {
    "Loop/process.json": file({ name: "Loop", version: 1, description: "Spawn in a loop." }),
    "Loop/process.fsm.json": file({
      key: "Loop",
      description: "Spawn a child per visit.",
      outcome: "The last child ended.",
      transitions: [
        ["", "*", "Spread"],
        ["Spread", "again", "Spread"],
        ["Spread", "joined", ""],
      ],
      states: [
        {
          key: "Spread",
          description: "Spawn a child.",
          outcome: "Spawned.",
          spawns: ["Kid"],
          outputs: { variables: [{ name: "round", required: false }] },
          events: { again: "Again.", joined: "The last child ended." },
        },
      ],
    }),
    // The last visit lets its child end (the shared go.txt): earlier children wait until cancelled.
    "Loop/handlers/main/spread.ts": [
      `export async function Spread(ctx: any) {`,
      `  ctx.spawn(${key}, { process: "Kid" });`,
      `  if (ctx.visit === ${options.rounds} && !(await ctx.shared.read("go.txt"))) {`,
      `    await ctx.shared.write("go.txt", "go");`,
      `  }`,
      `}`,
      ``,
    ].join("\n"),
    "Loop/triggers/spread.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Spread = observe({ watch: ["child:*", "job:*"] }, (d) => {`,
      `  const visit = d.get("state:visit") as number;`,
      `  if (visit < ${options.rounds}) {`,
      `    const ready = ${options.waitForChild} ? d.list("child:").length >= visit : true;`,
      `    return ready ? { event: "again", assign: { round: visit } } : undefined;`,
      `  }`,
      `  return (d.get(${job}) as any)?.status === "done" ? "joined" : undefined;`,
      `});`,
      ``,
    ].join("\n"),
    "Kid/process.json": file({ name: "Kid", version: 1, description: "Wait for the go." }),
    "Kid/process.fsm.json": file({
      key: "Kid",
      description: "End once the parent says go.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Work"],
        ["Work", "done", ""],
      ],
      states: [{ key: "Work", description: "End.", outcome: "Done.", events: { done: "Done." } }],
    }),
    "Kid/triggers/work.ts": `export const Work = { watch: ["shared:/go.txt"], observe: (d: any) => (d.get("shared:/go.txt") ? "done" : undefined) };\n`,
  };
}

export const spawnScenarios: Scenario[] = [
  {
    name: "spawn: a spawning state entered again spawns a new child under the same key",
    replay: true,
    async run(host) {
      const s = await setup(host, loopLibrary({ sameKey: true, waitForChild: true, rounds: 2 }));
      const run = await s.engine.start({
        process: s.hashes.get("Loop") as string,
        actor: user,
        runId: "r1",
      });
      const end = await run.finished;
      await s.history.settled("r1");
      check(end.event === "joined", `the run ends: ${json(end)}`);
      const record = await jobStore(s.runStore.files, "r1", "root").read("c");
      const outcome = record?.outcome as { instance?: string; status?: string } | undefined;
      check(
        record?.by.visit === 2 && outcome?.instance === "root.2" && outcome.status === "completed",
        `the second visit's job got a new child: ${json(record)}`,
      );
    },
  },
  {
    name: "spawn: a crash between recording a child's id and creating the child gives one child",
    replay: false,
    // Not in the replay mode: its run store hangs on purpose (the crash it tests): a copy of it
    // hangs too.
    async run(host) {
      let wrapped: ReturnType<typeof hangingStore> | undefined;
      const hanging: ScenarioHost = {
        ...host,
        runStore: async () => {
          wrapped = hangingStore(await host.runStore());
          return wrapped.store;
        },
      };
      // The first host dies once the child's id is recorded, before the child's start is.
      const s = await setup(hanging, fanLibrary());
      wrapped?.hang("root.1");
      await s.engine.start({
        process: s.hashes.get("Fan") as string,
        actor: user,
        parameters: { items: ["a"] },
        runId: "r1",
      });
      const jobs = jobStore(s.runStore.files, "r1", "root");
      for (let i = 0; i < 200; i++) {
        if ((await jobs.read("child-0"))?.handle) break;
        await new Promise((r) => setTimeout(r, 5));
      }
      const recorded = await jobs.read("child-0");
      check(recorded?.handle === "root.1", `the child's id is recorded: ${json(recorded)}`);
      check(
        !(await s.runStore.files.exists(`${runFolder("r1")}/instances/root.1/snapshot.json`)),
        "no child yet",
      );
      // A new host resumes the run.
      wrapped?.hang(undefined);
      const second = s.another();
      const resumed = await second.history.resume("r1");
      const end = await resumed.finished;
      await second.history.settled("r1");
      check(end.event === "joined", `the run completes: ${json(end)}`);
      const children = resumed.snapshot().filter((i) => i.instance !== "root");
      check(
        json(children.map((c) => [c.instance, c.status])) === json([["root.1", "completed"]]),
        `one child: ${json(children.map((c) => [c.instance, c.status]))}`,
      );
      const record = await jobs.read("child-0");
      check(
        record?.status === "done" &&
          (record.outcome as { instance?: string })?.instance === "root.1",
        `the spawn's outcome is the child's end: ${json(record)}`,
      );
    },
  },
  {
    name: "spawn: a parent fans out to children and joins them through the shared data",
    replay: true,
    async run(host) {
      const s = await startFan(host, { items: ["a", "b", "c"], prefix: "p" });
      const end = await s.run.finished;
      check(end.status === "completed" && end.event === "joined", `the run: ${json(end)}`);
      const shared = `${runFolder("r1")}/shared`;
      check((await readStore(s, `${shared}/count.txt`)) === "3", "every child counted itself once");
      for (const [i, item] of ["a", "b", "c"].entries()) {
        const instance = `root.${i + 1}`;
        const got = await readStore(s, `${shared}/results/${item}.txt`);
        check(got === `p:${item}`, `${instance} wrote its result: ${got}`);
        const own = await readStore(s, `${runFolder("r1")}/instances/${instance}/data/out.txt`);
        check(own === item, `${instance} wrote its own folder: ${own}`);
        const [start] = await readEntries(s.history, "r1", instance);
        check(
          json(start) ===
            json({
              type: "start",
              instance,
              process: "Child",
              hash: s.hashes.get("Child"),
              variables: { prefix: "p", item },
              actor: user,
              parent: { instance: "root", state: "Spread", visit: 1 },
              item,
            }),
          `${instance} starts with its parameters and item: ${json(start)}`,
        );
      }
      check(
        !(await s.runStore.files.exists(`${runFolder("r1")}/instances/root/data/out.txt`)),
        "no child wrote its parent's files",
      );
      const record = JSON.parse((await readStore(s, `${runFolder("r1")}/run.json`)) ?? "{}");
      check(
        json(record.pinned) === json([s.hashes.get("Fan"), s.hashes.get("Child")]),
        `the run pins its closure: ${json(record.pinned)}`,
      );
    },
  },
  {
    name: "spawn: a child starts with the defaults of its parameters filled in",
    replay: true,
    async run(host) {
      const s = await startFan(host, { items: ["a"], prefix: "p" }, { childMarkDefault: "!" });
      const end = await s.run.finished;
      check(end.status === "completed", `the run: ${json(end)}`);
      const [start] = await readEntries(s.history, "r1", "root.1");
      check(
        json(start?.variables) === json({ prefix: "p", mark: "!", item: "a" }),
        `the child's variables have the schema's default (statewalker-fsm#309): ${json(start)}`,
      );
    },
  },
  {
    name: "spawn: a spawn past the limit is a failed step check",
    replay: true,
    async run(host) {
      // The manifest lowers the host's limit of 3 to 2; it could not raise it.
      const lowered = await startFan(
        host,
        { items: ["a", "b", "c"] },
        { limits: { spawnsPerState: 2 }, hostLimits: { spawnsPerState: 3 } },
      );
      const end = await lowered.run.finished;
      check(end.status === "failed", `the run fails: ${json(end)}`);
      const [step] = await failures(lowered.history, "root");
      check(
        (step?.facts as Record<string, unknown>)?.check === "spawn",
        `the spawn check failed: ${json(step)}`,
      );
      const raised = await startFan(
        host,
        { items: ["a", "b", "c"] },
        { limits: { spawnsPerState: 5 }, hostLimits: { spawnsPerState: 2 } },
      );
      check((await raised.run.finished).status === "failed", "a manifest cannot raise a limit");
      const perRun = await startFan(
        host,
        { items: ["a", "b", "c"] },
        { hostLimits: { instancesPerRun: 3 } },
      );
      check((await perRun.run.finished).status === "failed", "the run's limit counts the root");
    },
  },
  {
    name: "spawn: children beyond the concurrency limit wait their turn in spawn order",
    replay: true,
    async run(host) {
      const s = await setup(host, fanLibrary(), { limits: { concurrency: 2 } });
      let running = 0;
      let most = 0;
      const started: string[] = [];
      s.engine.bus.on("step", (e) => {
        if (e.instance === "root" || e.step !== 0) return;
        started.push(e.instance);
        most = Math.max(most, ++running);
      });
      s.engine.bus.on("instance.ended", (e) => {
        if (e.instance !== "root") running--;
      });
      const run = await s.engine.start({
        process: s.hashes.get("Fan") as string,
        actor: user,
        parameters: { items: ["a", "b", "c", "d", "e"] },
        runId: "r1",
      });
      check((await run.finished).status === "completed", "the run completes");
      check(most === 2, `at most 2 children ran at once: ${most}`);
      check(
        json(started) === json(["root.1", "root.2", "root.3", "root.4", "root.5"]),
        `children start in spawn order: ${json(started)}`,
      );
    },
  },
  {
    name: "spawn: parameters are checked against the child's schema, names against the closure",
    replay: true,
    async run(host) {
      const badParams = await startFan(host, { items: ["a"], prefix: 5 });
      check((await badParams.run.finished).status === "failed", "bad parameters fail the spawn");
      const [step] = await failures(badParams.history, "root");
      check(
        String((step?.facts as Record<string, unknown>)?.message).includes("prefix"),
        `the failure names the parameter: ${json(step)}`,
      );
      const unknown = await startFan(host, { items: ["a"], child: "Fan" });
      check((await unknown.run.finished).status === "failed", "only declared children spawn");
    },
  },
  {
    name: "spawn: a spawn job the run store cannot write fails the spawning state with its error",
    replay: false,
    async run(host) {
      // The job's own record cannot be written (its write-ahead, and its failure record too).
      const job = runFilePath("r1", jobPath("root", "child-0"));
      const refused = await startFan(host, { items: ["a"] }, { store: refusingWrites(job) });
      const end = await within(refused.run.finished, 1500, "the run whose job write fails");
      check(end.status === "failed", `the run fails: ${json(end)}`);
      const [step] = await failures(refused.history, "root");
      const facts = step?.facts as Record<string, unknown> | undefined;
      check(
        facts?.check === "spawn" && String(facts.message).includes("ENAMETOOLONG"),
        `the spawning state fails with the store's error: ${json(step)}`,
      );
    },
  },
  {
    name: "spawn: a failing child reaches its parent as childFailed",
    replay: true,
    async run(host) {
      const routed = await startFan(host, { items: ["a", "bad"] });
      const end = await routed.run.finished;
      check(end.event === "recovered", `the parent's chart routes childFailed: ${json(end)}`);
      const [step] = await failures(routed.history, "root");
      check(
        step?.event === "childFailed" &&
          json(step.facts) ===
            json({ check: "child", child: "root.2", process: "Child", event: "failed" }),
        `childFailed carries the child: ${json(step)}`,
      );
      const unrouted = await startFan(host, { items: ["bad"] }, { recover: false });
      const end2 = await unrouted.run.finished;
      check(end2.status === "failed", `unrouted, the parent fails: ${json(end2)}`);
      const [step2] = await failures(unrouted.history, "root");
      check(
        step2?.event === "failed" && (step2.facts as Record<string, unknown>).check === "child",
        `the failure is the child's: ${json(step2)}`,
      );
    },
  },
  {
    name: "spawn: a run with children restores at any stamp and resumes without spawning twice",
    replay: true,
    async run(host) {
      const first = await setup(host, fanLibrary(), { limits: { concurrency: 1 } });
      const run = await first.engine.start({
        process: first.hashes.get("Fan") as string,
        actor: user,
        parameters: { items: ["a", "b", "c"] },
        runId: "r1",
      });
      run.control.hold();
      await first.history.settled("r1");
      check(await run.control.step(), "the first child's done is committed");
      await first.history.settled("r1");
      // root.1 ended, root.2 runs with its proposal held, root.3 waits its turn.
      const state = await first.history.restore("r1");
      const status = Object.fromEntries(
        state.instances.map((i) => [i.instance, [i.status, i.machine.path]]),
      );
      check(
        json(status) ===
          json({
            root: ["running", ["Fan", "Spread"]],
            "root.1": ["completed", []],
            "root.2": ["running", ["Child", "Work"]],
            "root.3": ["running", []],
          }),
        `restored: ${json(status)}`,
      );
      check((await state.readShared("results/a.txt")) === "r:a", "shared data is restored");
      check(typeof state.shared["results/a.txt"] === "string", "with its version");

      const second = first.another();
      const resumed = await second.history.resume("r1");
      check((await resumed.finished).status === "completed", "the resumed run completes");
      const children = resumed.snapshot().filter((i) => i.instance !== "root");
      check(
        json(children.map((c) => c.instance)) === json(["root.1", "root.2", "root.3"]),
        `no child was spawned twice: ${json(children.map((c) => c.instance))}`,
      );
      const entries: HistoryEntry[] = [];
      for await (const e of second.history.entries("r1", "root.3")) entries.push(e);
      check(
        entries.filter((e) => e.type === "start").length === 1,
        "root.3 started once, after its turn came",
      );
    },
  },
  {
    name: "spawn: a trigger that spawns a child and returns its event does not wait for the child",
    replay: true,
    async run(host) {
      const s = await setup(host, earlyLibrary({ returns: true }));
      const commits: string[] = [];
      s.engine.bus.on("run.committed", (c) => {
        commits.push(c.stamp);
      });
      const run = await s.engine.start({
        process: s.hashes.get("Early") as string,
        actor: user,
        runId: "r1",
      });
      const end = await Promise.race([
        run.finished,
        new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 5_000)),
      ]);
      check(end?.status === "completed", `the root completes without waiting: ${json(end)}`);
      // The cancelled child's end is written and committed once the run tree rests.
      await s.history.settled("r1");
      const logged = await readEntries(s.history, "r1", "root.1");
      check(logged[logged.length - 1]?.type === "end", `the child ended: ${json(logged)}`);
      let last = "";
      for await (const e of s.history.entries("r1", "root.1")) last = e.stamp;
      check(commits[commits.length - 1] === last, "the last commit covers the cancelled child");
    },
  },
  {
    name: "spawn: a spawning state's exit cancels its running child, recorded and committed",
    replay: true,
    async run(host) {
      const s = await setup(host, earlyLibrary());
      const commits: string[] = [];
      s.engine.bus.on("run.committed", (c) => {
        commits.push(c.stamp);
      });
      const run = await s.engine.start({
        process: s.hashes.get("Early") as string,
        actor: user,
        runId: "r1",
      });
      check((await run.finished).status === "completed", "the root completes");
      await s.history.settled("r1");
      const child = run.snapshot().find((i) => i.instance === "root.1");
      check(child?.status === "cancelled", `the child is cancelled: ${json(child)}`);
      const logged = await readEntries(s.history, "r1", "root.1");
      const last = logged[logged.length - 1];
      check(
        last?.type === "end" && last.status === "cancelled",
        `the child's end is logged: ${json(last)}`,
      );
      let lastStamp = "";
      for await (const e of s.history.entries("r1", "root.1")) lastStamp = e.stamp;
      check(
        commits[commits.length - 1] === lastStamp,
        `the last commit covers the child: ${commits[commits.length - 1]} < ${lastStamp}`,
      );
      // Its handler's late write, after it ended, is refused.
      await new Promise((r) => setTimeout(r, 60));
      const state = await s.history.restore("r1");
      check((await state.readShared("late.txt")) === undefined, "no write after the child ended");
    },
  },
];
