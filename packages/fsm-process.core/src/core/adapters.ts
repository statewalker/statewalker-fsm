// The portable adapters of the required ports: they run on every runtime.

import { compressedRunStore } from "./compressed-store.ts";
import { bundleFiles, loadBundle, type ProcessBundle } from "../definitions/index.ts";
import type {
  AccessPolicy,
  Actor,
  Clock,
  LoadedProcess,
  ProcessLoader,
  ProcessModule,
  RunFiles,
  RunStore,
} from "./ports.ts";
import { localTriggers } from "./triggers.ts";

/** A clock that moves only when told to: tests and engine scenarios. */
export type ManualClock = Clock & {
  /** Moves the time forward by `ms`, firing the alarm when it comes due. */
  advance(ms: number): void;
  /** Sets the time (never backwards), firing the alarm when it comes due. */
  set(time: number): void;
  /** The armed alarm, if any. */
  readonly alarm: number | undefined;
};

export function manualClock(start = 0): ManualClock {
  let time = start;
  let alarm: number | undefined;
  const handlers = new Set<() => void>();
  const set = (next: number) => {
    time = Math.max(time, next);
    if (alarm !== undefined && alarm <= time) {
      alarm = undefined;
      for (const handler of [...handlers]) handler();
    }
  };
  return {
    now: () => time,
    setAlarm(at) {
      alarm = at;
      if (at !== undefined) set(time);
    },
    onAlarm(handler) {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
    advance: (ms) => set(time + ms),
    set,
    get alarm() {
      return alarm;
    },
  };
}

/**
 * The real-time clock: `Date.now()` and one `setTimeout` alarm. It wakes the engine only while the
 * process (a page, a Worker, a Node process) lives; an alarm already due fires on the next tick, so
 * timers that came due while nothing ran fire when the engine loads again.
 */
export function systemClock(): Clock {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const handlers = new Set<() => void>();
  // setTimeout's delay is a 32-bit signed integer: longer waits are re-armed in steps.
  const MAX_DELAY = 2 ** 31 - 1;
  const arm = (at: number) => {
    const delay = at - Date.now();
    timer = setTimeout(
      () => {
        timer = undefined;
        if (at > Date.now()) return arm(at);
        for (const handler of [...handlers]) handler();
      },
      Math.min(Math.max(delay, 0), MAX_DELAY),
    );
  };
  return {
    now: () => Date.now(),
    setAlarm(at) {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      if (at !== undefined) arm(at);
    },
    onAlarm(handler) {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
  };
}

/**
 * The access policy of standalone use: `user` may do everything, nobody else anything. There is
 * no silent default: a host selects it explicitly.
 */
export function singleUserPolicy(
  user: Actor = { kind: "person", id: "user" },
): AccessPolicy & { user: Actor } {
  const isUser = (actor: Actor) => actor.kind === user.kind && actor.id === user.id;
  return { user, can: (actor) => isUser(actor), hasRole: (actor) => isUser(actor) };
}

/** Where an {@link importLoader} finds a bundle: as built, or as its stored files. */
export type BundleSource = (
  hash: string,
) => Promise<ProcessBundle | Record<string, string> | undefined>;

/** Turns a bundle's module text into a module through `import()` of a `data:` URL. */
async function importModule(code: string): Promise<ProcessModule> {
  const url = `data:text/javascript;charset=utf-8,${encodeURIComponent(code)}`;
  const module = (await import(/* @vite-ignore */ url)) as {
    triggers?: Record<string, unknown>;
  } & Partial<Omit<ProcessModule, "triggers">>;
  return {
    triggers: localTriggers(module.triggers ?? {}),
    handlers: module.handlers ?? {},
    exits: module.exits ?? {},
    cleanups: module.cleanups ?? {},
    scripted: module.scripted ?? {},
    ...(module.migrations ? { migrations: module.migrations } : {}),
  };
}

/**
 * The process loader of Node and the browser: finds the bundle by hash, checks it (`loadBundle`:
 * known format, chart, hash) and imports its module. Loaded processes are cached by hash.
 */
export function importLoader(source: BundleSource): ProcessLoader {
  const cache = new Map<string, Promise<LoadedProcess>>();
  const load = async (hash: string): Promise<LoadedProcess> => {
    const found = await source(hash);
    if (!found) throw new Error(`no process bundle ${hash}`);
    const files =
      "manifest" in found && typeof found.manifest === "object"
        ? bundleFiles(found as ProcessBundle)
        : (found as Record<string, string>);
    const bundle = await loadBundle(files, { hash });
    return { bundle, module: await importModule(bundle.module) };
  };
  return {
    load(hash) {
      let loaded = cache.get(hash);
      if (!loaded) {
        loaded = load(hash);
        loaded.catch(() => cache.delete(hash));
        cache.set(hash, loaded);
      }
      return loaded;
    },
  };
}

/** The run store over any FilesApi: Node's, OPFS, or the in-memory one in tests. */
export function filesRunStore(files: RunFiles): RunStore {
  return compressedByChoice({ files });
}

/**
 * Prototype only (statewalker-fsm#243 option c): with FSM_COMPRESS=1 in the environment, the
 * store compresses its engine formats (compressed-store.ts), so the suite runs through it.
 */
export function compressedByChoice<S extends RunStore>(store: S): S {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env;
  return env?.FSM_COMPRESS === "1" ? (compressedRunStore(store) as S) : store;
}
