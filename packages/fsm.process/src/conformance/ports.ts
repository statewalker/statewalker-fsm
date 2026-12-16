// Port suites: the tests every adapter of a port passes on its runtime. Runner-neutral: a test
// throws a ConformanceError when the adapter fails it.
import type { AgentAdapter, AgentCall, AgentEvent } from "../agents/index.ts";
import type {
  AccessPolicy,
  Actor,
  Clock,
  ProcessLoader,
  RunLease,
  RunLock,
  RunStore,
} from "../core/index.ts";
import { utf8Text } from "../core/index.ts";
import { type Bundler, buildLibrary, type ProcessBundle } from "../definitions/index.ts";
import { ConformanceError, check, json, oneLeafProcess } from "./util.ts";

export type PortTest<S> = { name: string; run(subject: S): Promise<void> };
export type PortSuite<S> = { port: string; tests: PortTest<S>[] };

/** A clock under test, and how the suite lets time pass (a manual clock moves, a real one waits). */
export type ClockSubject = { clock: Clock; advance(ms: number): Promise<void> };

export const clockSuite: PortSuite<ClockSubject> = {
  port: "clock",
  tests: [
    {
      name: "clock: now() never goes backwards",
      async run({ clock, advance }) {
        const a = clock.now();
        await advance(5);
        const b = clock.now();
        check(b >= a + 5, `expected at least ${a + 5}, got ${b}`);
      },
    },
    {
      name: "clock: the alarm fires once when it comes due, and a new alarm replaces it",
      async run({ clock, advance }) {
        let fired = 0;
        const off = clock.onAlarm(() => fired++);
        clock.setAlarm(clock.now() + 50);
        clock.setAlarm(clock.now() + 10);
        await advance(20);
        check(fired === 1, `expected the replaced alarm to fire once, fired ${fired} times`);
        await advance(50);
        check(fired === 1, `the alarm fired again: ${fired} times`);
        clock.setAlarm(clock.now() + 10);
        clock.setAlarm(undefined);
        await advance(20);
        check(fired === 1, "a cleared alarm fired");
        off();
      },
    },
  ],
};

/** A policy under test, and an actor it allows everything. */
export type AccessPolicySubject = { policy: AccessPolicy; allowed: Actor };

export const accessPolicySuite: PortSuite<AccessPolicySubject> = {
  port: "access policy",
  tests: [
    {
      name: "access policy: answers can() and hasRole() for an allowed and an unknown actor",
      async run({ policy, allowed }) {
        check(await policy.can(allowed, "process.start", { process: "P" }), "allowed may start");
        check(await policy.can(allowed, "run.read", { run: "r1" }), "allowed may read");
        const stranger: Actor = { kind: "person", id: "stranger-without-any-rights" };
        check(!(await policy.can(stranger, "run.read", { run: "r1" })), "a stranger may not read");
        check(!(await policy.hasRole(stranger, "reviewer", "r1")), "a stranger holds no role");
      },
    },
  ],
};

/** The bundler that builds the suite's processes, and a loader over the built bundles. */
export type ProcessLoaderSubject = {
  bundler: Bundler;
  loader(bundles: Map<string, ProcessBundle>): ProcessLoader;
};

export const processLoaderSuite: PortSuite<ProcessLoaderSubject> = {
  port: "process loader",
  tests: [
    {
      name: "process loader: loads a bundle by hash into its triggers and handlers",
      async run({ bundler, loader }) {
        const files = oneLeafProcess("P");
        files["P/handlers/actions/root.ts"] = `export function P() {}\n`;
        const built = await buildLibrary(files, { bundler });
        check(built.valid, `the build failed: ${json(built.issues)}`);
        const bundle = built.bundles[0];
        const loaded = await loader(new Map([[bundle.manifest.hash, bundle]])).load(
          bundle.manifest.hash,
        );
        check(loaded.bundle.manifest.name === "P", "the manifest is the bundle's");
        const work = loaded.module.triggers.Work;
        check(
          typeof work?.evaluate === "function" && !work.problem,
          "the Work trigger is loaded as a declaration",
        );
        check(
          typeof loaded.module.handlers.actions?.P === "function",
          "the actions layer's P handler is loaded",
        );
      },
    },
    {
      name: "process loader: refuses an unknown hash",
      async run({ loader }) {
        let refused = false;
        try {
          await loader(new Map()).load("0".repeat(64));
        } catch {
          refused = true;
        }
        check(refused, "loading an unknown hash must fail");
      },
    },
  ],
};

export type RunStoreSubject = { runStore: RunStore };

const text = new TextEncoder();
async function readAll(store: RunStore, path: string): Promise<string> {
  return utf8Text(store.files.read(path));
}

export const runStoreSuite: PortSuite<RunStoreSubject> = {
  port: "run store",
  tests: [
    {
      name: "run store: writes, reads back, lists and removes files",
      async run({ runStore }) {
        await runStore.files.write("/r1/root/log/a.jsonl", [text.encode("one\n")]);
        await runStore.files.write("/r1/root/log/b.jsonl", [text.encode("two\n")]);
        check((await readAll(runStore, "/r1/root/log/a.jsonl")) === "one\n", "a reads back");
        const names: string[] = [];
        for await (const entry of runStore.files.list("/r1/root/log")) names.push(entry.name);
        check(json(names.sort()) === json(["a.jsonl", "b.jsonl"]), `listed ${json(names)}`);
        check(await runStore.files.remove("/r1/root/log/a.jsonl"), "a is removed");
        check(!(await runStore.files.exists("/r1/root/log/a.jsonl")), "a is gone");
      },
    },
    {
      // A reader seeing a file mid-creation parsed "" (statewalker/statewalker-fsm#267).
      name: "run store: a file being written for the first time is absent until its write completes",
      async run({ runStore }) {
        const path = "/r1/root/jobs/new.json";
        let release: () => void = () => {};
        const held = new Promise<void>((resolve) => {
          release = resolve;
        });
        let started: () => void = () => {};
        const consumed = new Promise<void>((resolve) => {
          started = resolve;
        });
        // The write's source yields once it is being consumed, then waits: the write is open.
        const writing = runStore.files.write(
          path,
          (async function* () {
            started();
            await held;
            yield text.encode('{"a":1}');
          })(),
        );
        await consumed;
        const seen = await runStore.files.exists(path);
        const read = await readAll(runStore, path);
        release();
        await writing;
        check(!seen, "the file does not exist while its first write is open");
        check(read === "", `nothing reads while its first write is open: ${json(read)}`);
        check((await readAll(runStore, path)) === '{"a":1}', "the file reads once written");
      },
    },
    {
      name: "run store: append, when the adapter has it, adds bytes to the end of a file",
      async run({ runStore }) {
        if (!runStore.append) return;
        await runStore.append("/r1/root/log/c.jsonl", text.encode("one\n"));
        await runStore.append("/r1/root/log/c.jsonl", text.encode("two\n"));
        const read = await readAll(runStore, "/r1/root/log/c.jsonl");
        check(read === "one\ntwo\n", `appended: ${json(read)}`);
      },
    },
  ],
};

/**
 * Run locks under test: `lock()` gives a lock of another host over the same storage (another
 * process, another tab); `wait(ms)` lets time pass. Leases that expire (a lease file) also give
 * `ttl`, the ms a lease lasts after its last renewal, and `abandon(lease)`, which makes its holder
 * stop renewing without releasing (a host that died); without them (a Web Lock, freed when its
 * holder dies) the expiry test is skipped.
 */
export type RunLockSubject = {
  lock(): RunLock | Promise<RunLock>;
  wait(ms: number): Promise<void>;
  ttl?: number;
  abandon?(lease: RunLease): Promise<void>;
};

const TTL = 50;

async function held(lock: RunLock, run: string): Promise<RunLease> {
  const lease = await lock.acquire(run);
  check(lease?.held, `expected to take the lease of ${run}`);
  return lease;
}

export const runLockSuite: PortSuite<RunLockSubject> = {
  port: "run lock",
  tests: [
    {
      name: "run lock: one holder per run; another run is free",
      async run({ lock }) {
        const a = await lock();
        const b = await lock();
        const lease = await held(a, "r1");
        check(lease.run === "r1", `the lease names its run: ${lease.run}`);
        check((await b.acquire("r1")) === undefined, "another host must not take a held run");
        check((await a.acquire("r1")) === undefined, "a held run is not taken twice");
        const other = await held(b, "r2");
        await lease.release();
        await other.release();
      },
    },
    {
      name: "run lock: a released lease is free at once, and is no longer held",
      async run({ lock }) {
        const a = await lock();
        const b = await lock();
        const lease = await held(a, "r1");
        let lost = 0;
        lease.onLost(() => lost++);
        await lease.release();
        check(!lease.held, "a released lease is not held");
        check(lost === 0, "a release is not a loss");
        const next = await held(b, "r1");
        await next.release();
      },
    },
    {
      name: "run lock: a renewed lease is never taken over",
      async run({ lock, ttl = TTL, wait }) {
        const a = await lock();
        const b = await lock();
        const lease = await held(a, "r1");
        await wait(ttl * 3);
        check(lease.held, "a renewed lease stays held");
        check((await b.acquire("r1")) === undefined, "a renewed lease must not be taken over");
        await lease.release();
      },
    },
    {
      name: "run lock: an abandoned lease is taken over only after it expires, and its holder learns it lost it (expiring leases only)",
      async run({ lock, ttl, abandon, wait }) {
        if (ttl === undefined || !abandon) return;
        const a = await lock();
        const b = await lock();
        const lease = await held(a, "r1");
        let lost = 0;
        lease.onLost(() => lost++);
        await abandon(lease);
        check((await b.acquire("r1")) === undefined, "an unexpired lease must not be taken over");
        await wait(ttl * 2);
        // Its holder learns of the loss by itself (its renewal timer), before anyone asks.
        check(lost === 1, `the abandoned holder learns once that it lost the lease: ${lost}`);
        const next = await held(b, "r1");
        check(!lease.held, "the abandoned lease is no longer held");
        check(lost === 1, `the abandoned holder learns only once: ${lost}`);
        // Right after the takeover, with no wait: the new lease is fresh, so a third host can be
        // refused only by it, whatever a slow runner's stalls do to the new holder's renewals
        // (statewalker-fsm#196).
        await lease.release();
        const third = await lock();
        check(
          (await third.acquire("r1")) === undefined,
          "the old holder's release must not free a lease it lost",
        );
        await next.release();
      },
    },
  ],
};

/**
 * An agent adapter under test. `call(signal)` gives a call it answers with the outputs
 * `{ answer: "42" }` (a scripted stand-in, a fake command, …); `slowCall()` one it works on until
 * aborted.
 */
export type AgentAdapterSubject = {
  adapter: AgentAdapter;
  call(): AgentCall;
  slowCall(): AgentCall;
};

/** Reads a stream to its end; throws what it throws. */
async function drain(stream: AsyncIterable<AgentEvent>): Promise<AgentEvent[]> {
  const events: AgentEvent[] = [];
  for await (const event of stream) events.push(event);
  return events;
}

/** `promise`, or a ConformanceError after `ms`. */
function within<T>(promise: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ConformanceError(`${what} took over ${ms} ms`)), ms);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

export const agentAdapterSuite: PortSuite<AgentAdapterSubject> = {
  port: "agent adapter",
  tests: [
    {
      name: "agent adapter: a call streams its events and ends with one result, the last event",
      async run({ adapter, call }) {
        const events = await within(
          drain(adapter.run(call(), { signal: new AbortController().signal })),
          30_000,
          "the call",
        );
        const results = events.filter((e) => e.type === "result");
        check(results.length === 1, `exactly one result: ${json(events)}`);
        const last = events[events.length - 1];
        check(last.type === "result", `the result is the last event: ${json(events)}`);
        check(
          last.type === "result" && json(last.outputs) === json({ answer: "42" }),
          `the result has the outputs: ${json(last)}`,
        );
        for (const e of events) {
          check(
            ["text", "tool", "usage", "result"].includes(e.type),
            `only the port's event types: ${json(e)}`,
          );
        }
      },
    },
    {
      name: "agent adapter: an aborted call ends promptly, with an error and no result",
      async run({ adapter, slowCall }) {
        const controller = new AbortController();
        const events: AgentEvent[] = [];
        const reading = (async () => {
          for await (const e of adapter.run(slowCall(), { signal: controller.signal })) {
            events.push(e);
          }
        })();
        setTimeout(() => controller.abort(new Error("stop")), 20);
        let failed = false;
        await within(
          reading.catch(() => {
            failed = true;
          }),
          5_000,
          "ending after the abort",
        );
        check(failed, "the aborted stream throws");
        check(
          !events.some((e) => e.type === "result"),
          `no result after an abort: ${json(events)}`,
        );
      },
    },
    {
      name: "agent adapter: a call whose signal is already aborted ends at once",
      async run({ adapter, call }) {
        const controller = new AbortController();
        controller.abort(new Error("stop"));
        let failed = false;
        await within(
          drain(adapter.run(call(), { signal: controller.signal })).catch(() => {
            failed = true;
          }),
          5_000,
          "ending an aborted call",
        );
        check(failed, "an aborted call throws");
      },
    },
  ],
};
