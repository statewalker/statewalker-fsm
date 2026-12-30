// Triggers, as process code declares them (statewalker-root#693, the design of #687): pure,
// synchronous functions of a view of only the data they declare (`watch`, see data-keys.ts).
//
//   export const Review = observe({ watch: ["form:details", "clock"] }, (d) => ...);
//   export const Inbox = watchFolder("/inbox", { added: "received" });
//
// An observation returns an event (a name, or a Proposal) or nothing, whenever it is evaluated: it
// says what the data is now. A subscription keeps a cursor (`seen`, stored with the visit) and
// emits on a difference between the data and its cursor: it says that something changed, so a
// change made while the run was unloaded is seen on its first evaluation after a reload.
// The clock is data: `d.reached(t)` is `now >= t`, and until then `t` is a wake-up time.
//
// One definition each, also run where this module cannot be imported: process code gets the
// helpers (`observe`, `subscribe`, `watchFolder`) from the bundler, as TRIGGERS_MODULE's source,
// and a Worker Loader isolate gets the evaluator (`evaluateWith`) and the key rules it is given,
// as triggerRuntimeSource(). Both are generated from these functions' own source, so each one must
// be self-contained whatever a host's build does to the engine (keepNames, minify, a target down to
// ES2018; below it the evaluator is refused, shipped-source.ts, and the helpers still run:
// test/core/isolate-kept-names.test.ts and shipped-source-floor.test.ts, statewalker-fsm#368, #423):
//   - no imports, and no reference to anything at module scope, not even another helper;
//   - closures over parameters only; no `this`, no reliance on `fn.name`;
//   - no arrow or function expression bound to a name or a property (keepNames wraps those in its
//     helper, which a minified build renames), and no nested function declaration: methods instead;
//   - nothing that needs a runtime helper (decorators, class fields, async generators);
//   - results are plain data that crosses RPC.
import { type DataKey, isWatch, KEY_RULES, type KeyRules } from "./data-keys.ts";
import { checkShippedSource } from "./shipped-source.ts";

/**
 * An event a trigger proposes: its name, the facts that support it, and the variables it sets,
 * in the same commit as the transition (not when a step check refuses the event).
 */
export type Proposal = {
  event: string;
  facts?: Record<string, unknown>;
  assign?: Record<string, unknown>;
};

/** What a trigger may return: an event, a proposal, or nothing. */
// biome-ignore lint/suspicious/noConfusingVoidType: a trigger may return nothing
export type Emit = string | Proposal | undefined | null | void;

/** An entry of a listing: a file or folder name, or the path of a key of a kind. */
export type ListEntry = { name: string };

/** What a trigger reads: only what it declares; a read outside it throws. */
export type TriggerView = {
  /** The value at a key (`var:order.total`, `form:details`, `child:root.1`, `state:enteredAt`). */
  get(key: DataKey): unknown;
  /** The entries of a folder (`file:/inbox`) or of a kind (`child:`). */
  list(folder: DataKey): ListEntry[];
  /** The time (needs `clock` in the watches). */
  now(): number;
  /** Whether the clock reached `time` (needs `clock`); until then `time` is a wake-up time. */
  reached(time: number | undefined): boolean;
};

export type ObserveTrigger = {
  readonly watch: readonly DataKey[];
  observe(view: TriggerView): Emit;
};

export type SubscribeTrigger<Seen = unknown> = {
  readonly watch: readonly DataKey[];
  /** The cursor when the trigger is armed: what it has seen so far. */
  init(view: TriggerView): Seen;
  /** An event (or none) and the cursor once it is delivered. */
  on(view: TriggerView, seen: Seen): { event?: Emit; seen: Seen };
};

/** A trigger as process code exports it from `triggers/`. */
export type TriggerDecl = ObserveTrigger | SubscribeTrigger;

/** The module specifier process code imports the helpers from. */
export const TRIGGERS_MODULE = "@statewalker/fsm.process/triggers";

/** An observation over `options.watch`. */
export function observe(
  options: { watch: readonly DataKey[] },
  fn: (view: TriggerView) => Emit,
): ObserveTrigger {
  return { watch: options.watch.slice(), observe: fn };
}

/** A subscription over `options.watch`, with a cursor. */
export function subscribe<Seen>(
  options: { watch: readonly DataKey[] },
  handlers: {
    init(view: TriggerView): Seen;
    on(view: TriggerView, seen: Seen): { event?: Emit; seen: Seen };
  },
): SubscribeTrigger<Seen> {
  return { watch: options.watch.slice(), init: handlers.init, on: handlers.on };
}

/**
 * Files appearing in (`added`) or disappearing from (`removed`) a folder of the instance's files,
 * one event per file, with facts `{ name, path }`. Its cursor is the names it has seen.
 */
export function watchFolder(
  folder: string,
  events: { added?: string; removed?: string },
): SubscribeTrigger<string[]> {
  const base = `/${folder.replace(/^\/+|\/+$/g, "")}`;
  const key = `file:${base}`;
  return {
    watch: [`${key}/*`],
    init(view) {
      return view
        .list(key)
        .map((e) => e.name)
        .sort();
    },
    on(view, seen) {
      const now = view
        .list(key)
        .map((e) => e.name)
        .sort();
      if (events.added) {
        const name = now.find((n) => seen.indexOf(n) < 0);
        if (name !== undefined) {
          const facts = { name, path: `${base}/${name}` };
          return { event: { event: events.added, facts }, seen: seen.concat([name]).sort() };
        }
      }
      if (events.removed) {
        const name = seen.find((n) => now.indexOf(n) < 0);
        if (name !== undefined) {
          const facts = { name, path: `${base}/${name}` };
          return { event: { event: events.removed, facts }, seen: seen.filter((n) => n !== name) };
        }
      }
      return { seen };
    },
  };
}

/** Whether `value` is a trigger declaration (an observation or a subscription). */
export function isTriggerDecl(value: unknown): value is TriggerDecl {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  if (!Array.isArray(v.watch) || !v.watch.every((w) => typeof w === "string" && isWatch(w))) {
    return false;
  }
  return (
    typeof v.observe === "function" || (typeof v.init === "function" && typeof v.on === "function")
  );
}

/** What the engine reads to build a trigger's view: keys, folder listings and kinds. */
export function snapshotPlan(watch: readonly DataKey[]): {
  keys: DataKey[];
  folders: DataKey[];
  kinds: string[];
} {
  const keys: DataKey[] = [];
  const folders: DataKey[] = [];
  const kinds: string[] = [];
  for (const w of watch) {
    if (w === "clock" || w.startsWith("state:")) continue;
    if (w.endsWith(":*")) kinds.push(w.slice(0, -2));
    else if (w.endsWith("/*")) {
      // The root's folder is `file:/`, not `file:`, which is no key (statewalker-fsm#539).
      const folder = w.slice(0, -2);
      folders.push(folder.endsWith(":") ? `${folder}/` : folder);
    } else keys.push(w);
  }
  return { keys, folders, kinds };
}

/**
 * One evaluation's input: the time, the visit's own data, the values and listings of the watches
 * (a kind's listing under `<kind>:*`, a folder's under `<folder>/*`), and a subscription's cursor,
 * or `init` when it is armed.
 */
export type TriggerInput = {
  now: number;
  state: Record<string, unknown>;
  values: Record<DataKey, unknown>;
  lists: Record<DataKey, ListEntry[]>;
  seen?: unknown;
  init?: boolean;
};

/** An evaluation's result: its proposal, a subscription's cursor, and its wake-up times. */
export type TriggerResult = { proposal?: Proposal; seen?: unknown; wakes: number[] };

/** Evaluates a declared trigger over its input. Throws what the trigger throws. */
export function evaluateTrigger(decl: TriggerDecl, input: TriggerInput): TriggerResult {
  return evaluateWith(decl, input, KEY_RULES);
}

/** The evaluator, self-contained: the key rules are given to it (see the module's comment). */
export function evaluateWith(
  decl: TriggerDecl,
  input: TriggerInput,
  rules: KeyRules,
): TriggerResult {
  // Methods only: a build's keepNames wraps named arrows in a helper this source cannot reach.
  const watch = decl.watch;
  const wakes: number[] = [];
  const read = {
    outside(what: string) {
      return new Error(`read of ${what} outside the declared watches`);
    },
    clock() {
      if (watch.indexOf("clock") < 0) throw read.outside("the clock");
    },
    proposal(value: unknown): Proposal | undefined {
      if (value === undefined || value === null || value === "") return undefined;
      if (typeof value === "string") return { event: value };
      const p = value as Proposal;
      if (typeof value === "object" && typeof p.event === "string" && p.event) {
        return {
          event: p.event,
          ...(p.facts ? { facts: p.facts } : {}),
          ...(p.assign ? { assign: p.assign } : {}),
        };
      }
      throw new Error(`the trigger returned what is not an event: ${JSON.stringify(value)}`);
    },
  };
  const view: TriggerView = {
    get(key) {
      if (key.startsWith("state:")) return input.state[key.slice("state:".length)];
      if (!rules.covers(key, watch)) throw read.outside(key);
      if (key in input.values) return input.values[key];
      // A path below a key read whole: `var:order.total` from `var:order`.
      let base: string | undefined;
      for (const k of Object.keys(input.values)) {
        if (k.length < key.length && rules.related(k, key) && (!base || k.length > base.length)) {
          base = k;
        }
      }
      if (base === undefined) return undefined;
      let value: unknown = input.values[base];
      for (const part of key.slice(base.length + 1).split(/[./]/)) {
        if (typeof value !== "object" || value === null) return undefined;
        value = (value as Record<string, unknown>)[part];
      }
      return value;
    },
    list(folder) {
      if (!rules.listCovered(folder, watch)) throw read.outside(folder);
      return (input.lists[rules.folderPattern(folder)] ?? []).map((e) => ({ ...e }));
    },
    now() {
      read.clock();
      return input.now;
    },
    reached(time) {
      read.clock();
      if (typeof time !== "number" || Number.isNaN(time)) return false;
      if (input.now >= time) return true;
      wakes.push(time);
      return false;
    },
  };
  if ("observe" in decl && typeof decl.observe === "function") {
    const proposal = read.proposal(decl.observe(view));
    return { ...(proposal ? { proposal } : {}), wakes };
  }
  const sub = decl as SubscribeTrigger;
  if (input.init) return { seen: sub.init(view), wakes };
  const out = sub.on(view, input.seen);
  const proposal = read.proposal(out?.event);
  return { ...(proposal ? { proposal } : {}), seen: out?.seen, wakes };
}

/** A function's own source, bound to `name` (a build may have renamed the function). */
const defined = (name: string, fn: (...args: never[]) => unknown) =>
  `const ${name} = (${fn.toString()});\n`;

/** The source of the module process code imports as TRIGGERS_MODULE. */
export function triggersModuleSource(): string {
  return (
    `// ${TRIGGERS_MODULE}: generated by the engine from its own helpers.\n` +
    defined("observe", observe) +
    defined("subscribe", subscribe) +
    defined("watchFolder", watchFolder) +
    "export { observe, subscribe, watchFolder };\n"
  );
}

/**
 * The source of the evaluator for an isolate that cannot import this module: it defines
 * `evaluateTrigger(decl, input)`.
 */
export function triggerRuntimeSource(): string {
  checkShippedSource();
  return (
    Object.entries(KEY_RULES)
      .map(([name, fn]) => defined(`__${name}`, fn))
      .join("") +
    defined("__evaluateWith", evaluateWith) +
    `const evaluateTrigger = (decl, input) => __evaluateWith(decl, input, { ${Object.keys(KEY_RULES)
      .map((n) => `${n}: __${n}`)
      .join(", ")} });\n`
  );
}
