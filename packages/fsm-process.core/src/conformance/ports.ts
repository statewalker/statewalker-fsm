// Port suites: the tests every adapter of a port passes on its runtime. Runner-neutral: a test
// throws a ConformanceError when the adapter fails it.
import type { AccessPolicy, Actor, Clock, ProcessLoader, RunStore } from "../core/index.ts";
import { type Bundler, buildLibrary, type ProcessBundle } from "../definitions/index.ts";
import { check, json, oneLeafProcess } from "./util.ts";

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
        check(typeof loaded.module.triggers.Work === "function", "the Work trigger is loaded");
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
  const decoder = new TextDecoder();
  let out = "";
  for await (const chunk of store.files.read(path)) out += decoder.decode(chunk, { stream: true });
  return out + decoder.decode();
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
