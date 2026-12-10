// A minimal interpreter of the #687 model over the engine's chart (@statewalker/fsm) and the
// instance record (record.ts). It holds NO state between calls: every operation loads the
// records, acts, and writes them back (the checkpoint). Nothing awaits a person, a child or a
// timer: those are data that triggers observe.
//
// Replay mode: after every checkpoint a fresh interpreter (nothing shared) reloads every running
// instance, re-runs every active handler (and style B's reconcile) and evaluates every trigger
// twice; anything that changes the stored data, or a trigger that answers differently, fails.
import {
  FsmProcessSync,
  type FsmStateSync,
  isStateTransitionEnabled,
  STATUS_LEAF,
} from "@statewalker/fsm";
import type { StateInfo } from "../src/core/context.ts";
import type { Actor } from "../src/core/ports.ts";
import { stateTimers } from "../src/core/timers.ts";
import { canonicalJson } from "../src/definitions/hash.ts";
import type { ProcessState } from "../src/definitions/types.ts";
import type {
  DesiredCode,
  HandlerContext,
  ProcessCode,
  Proposal,
  StateView,
  TriggerContext,
} from "./api.ts";
import * as R from "./record.ts";
import type { InstanceRecord } from "./record.ts";
import type { MemStore, Store } from "./store.ts";

export const FAILED = "failed";
export const CHILD_FAILED = "childFailed";
export const TIMED_OUT = "timedOut";

export class NonIdempotentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NonIdempotentError";
  }
}

export type Library = Record<string, { chart: ProcessState; code: ProcessCode | DesiredCode }>;

export type InterpreterOptions = {
  store: Store;
  library: Library;
  clock: () => number;
  /** Replay everything after every checkpoint (needs a MemStore to compare). */
  replay?: boolean;
  /** Counts what the run did, for the measurements. */
  stats?: { checkpoints: number; replays: number; handlerRuns: number; triggerRuns: number };
};

const isLeaf = (c: ProcessState) => !c.states?.length && !c.transitions?.length;

function resolveState(chain: ProcessState[], key: string): ProcessState {
  for (let i = chain.length - 1; i >= 0; i--) {
    const found = chain[i].states?.find((s) => s.key === key);
    if (found) return found;
  }
  return { key };
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}

const toProposal = (v: string | Proposal | undefined): Proposal | undefined =>
  v === undefined ? undefined : typeof v === "string" ? { event: v } : v;

export class Interpreter {
  constructor(private readonly o: InterpreterOptions) {}

  // ---- public operations: each is load → act → checkpoint → settle -----------------------

  async start(run: string, process: string, variables: Record<string, unknown> = {}) {
    await R.writeRecord(this.o.store, R.newRecord(run, "root", process, variables));
    await this.settle(run);
  }

  /** A person submits a form: a data update; the triggers observe it. */
  async submit(
    run: string,
    instance: string,
    id: string,
    write: Parameters<typeof R.answerForm>[3],
    actor: Actor,
  ) {
    const r = await R.readRecord(this.o.store, run, instance);
    const state = r.data.find((d) => d.type === "request" && d.key === id)?.state ?? "";
    const refusal = R.answerForm(r, state, id, write, actor, this.o.clock());
    if (refusal) return refusal;
    await this.checkpoint(r);
    await this.settle(run);
    return undefined;
  }

  async runAction(run: string, instance: string, name: string, input: Record<string, unknown>, actor: Actor) {
    const r = await R.readRecord(this.o.store, run, instance);
    const state = r.path.find((s) => R.readAction(r, s, name)) ?? "";
    const refusal = R.runAction(r, state, name, { input, actor, at: this.o.clock() });
    if (refusal) return refusal;
    await this.checkpoint(r);
    await this.settle(run);
    return undefined;
  }

  /** The clock moved (the host's alarm): triggers observe the time. */
  async tick(run: string) {
    await this.settle(run);
  }

  /** The earliest timer of the run: what the host arms its one alarm for. */
  async nextAlarm(run: string): Promise<number | undefined> {
    const all = (await R.listRecords(this.o.store, run)).flatMap((r) => r.timers.map((t) => t.fireAt));
    return all.length ? Math.min(...all) : undefined;
  }

  /** Evaluates every trigger and commits, until nothing proposes anything. */
  async settle(run: string) {
    for (let guard = 0; guard < 1000; guard++) {
      let progressed = false;
      for (const r of await R.listRecords(this.o.store, run)) {
        if (r.status === "new") {
          await this.begin(r);
          progressed = true;
        } else if (r.status === "running") {
          const p = await this.evaluate(r, this.o.clock());
          if (p) {
            await this.commit(r, p);
            progressed = true;
          }
        }
      }
      if (!progressed) return;
    }
    throw new Error("the run does not settle");
  }

  // ---- the chart ----------------------------------------------------------------------------

  private code(process: string) {
    return this.o.library[process].code;
  }
  private isDesired(process: string) {
    return "states" in this.code(process);
  }

  /** The configs from the root down to each state of `path`. */
  private chains(r: InstanceRecord, path: string[]): Map<string, ProcessState[]> {
    const chart = this.o.library[r.process].chart;
    const out = new Map<string, ProcessState[]>();
    let chain: ProcessState[] = [];
    for (const key of path) {
      chain = chain.length ? [...chain, resolveState(chain, key)] : [chart];
      out.set(key, chain);
    }
    return out;
  }

  private info(chain: ProcessState[]): StateInfo {
    const c = chain[chain.length - 1];
    return {
      key: c.key,
      path: chain.map((x) => x.key),
      ...(c.description ? { description: c.description } : {}),
      ...(c.outcome ? { outcome: c.outcome } : {}),
      events: (c.events ?? {}) as StateInfo["events"],
      isLeaf: isLeaf(c),
    };
  }

  // ---- contexts -----------------------------------------------------------------------------

  private files(r: InstanceRecord) {
    const store = this.o.store;
    return {
      read: (p: string) => store.get(R.filePath(r.run, r.instance, p)),
      exists: async (p: string) => (await store.get(R.filePath(r.run, r.instance, p))) !== undefined,
      write: async (p: string, content: string) => {
        if ((await store.get(R.filePath(r.run, r.instance, p))) !== content) {
          await store.put(R.filePath(r.run, r.instance, p), content);
        }
      },
      remove: (p: string) => store.remove(R.filePath(r.run, r.instance, p)),
    };
  }

  private view(r: InstanceRecord, chain: ProcessState[]): StateView {
    const key = chain[chain.length - 1].key;
    const files = this.files(r);
    return {
      state: this.info(chain),
      visit: r.visits[key] ?? 0,
      item: r.item,
      enteredAt: r.entered[key] ?? 0,
      variables: r.variables,
      files: { read: files.read, exists: files.exists },
      form: (id) => R.readForm(r, key, id),
      action: (name) => R.readAction(r, key, name),
      child: (k) => R.findChild(r, key, k),
      children: () => r.children.filter((c) => c.state === key && c.visit === r.visits[key]),
    };
  }

  private handlerContext(r: InstanceRecord, chain: ProcessState[]): HandlerContext {
    const config = chain[chain.length - 1];
    const key = config.key;
    const view = this.view(r, chain);
    return {
      ...view,
      variables: r.variables,
      files: this.files(r),
      form: (id, overrides) => {
        const spec = config.asks?.[id];
        if (!spec) throw new Error(`${key} does not declare the form ${id}`);
        return R.openForm(r, key, id, spec, overrides);
      },
      action: (name, options = {}) =>
        R.offerAction(r, key, name, options.label ?? name, options.on ?? "actions"),
      spawn: (k, process, parameters = {}, item) => {
        const declared = (config.spawns ?? []).some((s) => s.process === process);
        if (!declared) throw new Error(`${key} does not declare the spawn of ${process}`);
        const found = R.findChild(r, key, k);
        if (found) return found;
        const child = R.addChild(r, key, k, process);
        this.pendingChildren.push(
          R.newRecord(r.run, child.instance, process, { ...parameters, ...(item !== undefined ? { item } : {}) }, {
            item,
            parent: { instance: r.instance, state: key, visit: child.visit, key: k },
          }),
        );
        return child;
      },
      show: (k, content) => R.showView(r, key, k, R.toBlocks(content)),
      now: () => r.entered[key] ?? 0,
    };
  }

  /** Children spawned by the handlers of the operation in progress, written with its checkpoint. */
  private pendingChildren: InstanceRecord[] = [];

  // ---- handlers and triggers ------------------------------------------------------------------

  /** Runs the handlers of `states` (root first): style A's handler, or style B's reconcile. */
  private async runHandlers(r: InstanceRecord, states: string[], now: number) {
    const chains = this.chains(r, r.path);
    for (const key of states) {
      const chain = chains.get(key);
      if (!chain) continue;
      if (this.o.stats) this.o.stats.handlerRuns++;
      if (this.isDesired(r.process)) await this.reconcile(r, chain, now);
      else await (this.code(r.process) as ProcessCode).handlers?.[key]?.(this.handlerContext(r, chain));
    }
  }

  /** Style B: makes the stored data match what the state function wants. */
  private async reconcile(r: InstanceRecord, chain: ProcessState[], now: number) {
    const key = chain[chain.length - 1].key;
    const fn = (this.code(r.process) as DesiredCode).states[key];
    if (!fn) return undefined;
    const d = (await fn({ ...this.view(r, chain), now: () => now })) ?? {};
    const ctx = this.handlerContext(r, chain);
    for (const [id, o] of Object.entries(d.forms ?? {})) ctx.form(id, o === true ? {} : o);
    for (const id of R.formIds(r, key)) if (!d.forms?.[id]) R.withdrawForm(r, key, id);
    for (const [name, o] of Object.entries(d.actions ?? {})) ctx.action(name, o === true ? {} : o);
    for (const [k, content] of Object.entries(d.show ?? {})) ctx.show(k, content);
    for (const [k, s] of Object.entries(d.spawn ?? {})) ctx.spawn(k, s.process, s.parameters, s.item);
    for (const [k, v] of Object.entries(d.set ?? {})) r.variables[k] = structuredClone(v);
    for (const [p, text] of Object.entries(d.files ?? {})) await ctx.files.write(p, text);
    return toProposal(d.event);
  }

  /**
   * What the current data proposes: a due timer, a failed child, then the leaf's trigger (style
   * A) or its state function's event (style B, after reconciling). Style A's trigger gets a
   * frozen copy of the data: a write throws.
   */
  private async evaluate(r: InstanceRecord, now: number): Promise<Proposal | undefined> {
    const due = r.timers.filter((t) => t.fireAt <= now).sort((a, b) => a.fireAt - b.fireAt)[0];
    if (due) return { event: due.event, facts: { timer: due.id, fireAt: due.fireAt } };
    const leaf = r.path[r.path.length - 1];
    const failed = r.children.find((c) => c.status === "failed" && c.state && r.path.includes(c.state) && c.visit === r.visits[c.state]);
    if (failed) return { event: CHILD_FAILED, facts: { child: failed.instance } };
    const chain = this.chains(r, r.path).get(leaf);
    if (!chain) return undefined;
    if (this.o.stats) this.o.stats.triggerRuns++;
    if (this.isDesired(r.process)) {
      const before = R.encodeRecord(r);
      const p = await this.reconcile(r, chain, now);
      if (R.encodeRecord(r) !== before || this.pendingChildren.length) await this.checkpoint(r);
      return p;
    }
    const trigger = (this.code(r.process) as ProcessCode).triggers?.[leaf];
    if (!trigger) return undefined;
    const frozen = deepFreeze(structuredClone(r));
    const ctx: TriggerContext = { ...this.view(frozen, chain), now: () => now };
    return toProposal(await trigger(ctx));
  }

  // ---- commits ------------------------------------------------------------------------------

  private async begin(r: InstanceRecord) {
    r.status = "running";
    if (r.parent) await this.updateParent(r, "running");
    await this.commit(r, { event: "" });
  }

  /** Commits `p`: exits (exit actions, then the visit's data is dropped), entries, handlers, checkpoint. */
  private async commit(r: InstanceRecord, p: Proposal) {
    const now = this.o.clock();
    let event = p.event;
    if (p.assign) for (const [k, v] of Object.entries(p.assign)) r.variables[k] = structuredClone(v);
    const chart = this.o.library[r.process].chart;
    const fsm = new FsmProcessSync(chart);
    const ops: { op: "enter" | "exit"; state: FsmStateSync }[] = [];
    fsm.onStateCreate((state) => {
      state.onEnter(() => ops.push({ op: "enter", state }));
      state.onExit(() => ops.push({ op: "exit", state }));
    });
    if (r.path.length) {
      fsm.restore({ status: STATUS_LEAF, event: r.event, stack: r.path.map((key) => ({ key, data: {} })) });
      if (!isStateTransitionEnabled(fsm, event)) event = isStateTransitionEnabled(fsm, FAILED) ? FAILED : event;
    }
    const alive = fsm.dispatch(event);
    const entered: string[] = [];
    let path = [...r.path];
    for (const { op, state } of ops) {
      if (op === "exit") {
        await this.exitState(r, path, state.key);
        path = path.slice(0, path.indexOf(state.key));
      } else {
        path = [...path, state.key];
        r.visits[state.key] = (r.visits[state.key] ?? 0) + 1;
        r.entered[state.key] = now;
        const chain = this.chains(r, path).get(state.key) as ProcessState[];
        const config = chain[chain.length - 1];
        r.timers.push(...stateTimers(config, now, r.variables, isLeaf(config)).timers);
        entered.push(state.key);
      }
    }
    r.path = alive ? path : [];
    r.event = event;
    if (!alive || !r.path.length) {
      r.status = event === FAILED ? "failed" : "completed";
      r.path = [];
      await this.checkpoint(r);
      if (r.parent) await this.updateParent(r, r.status, event);
      return;
    }
    await this.runHandlers(r, entered, now);
    await this.checkpoint(r);
  }

  private async exitState(r: InstanceRecord, path: string[], key: string) {
    const chain = this.chains(r, path).get(key);
    const exit = this.isDesired(r.process) ? undefined : (this.code(r.process) as ProcessCode).exits?.[key];
    if (exit && chain) {
      await exit(this.handlerContext(r, chain));
      if (this.o.replay) {
        const once = R.encodeRecord(r);
        await exit(this.handlerContext(r, chain));
        if (R.encodeRecord(r) !== once) throw new NonIdempotentError(`the exit action of ${key} is not idempotent`);
      }
    }
    for (const child of R.dropVisit(r, key)) {
      R.setChildStatus(r, child.instance, "cancelled", "cancel");
      const c = await R.readRecord(this.o.store, r.run, child.instance).catch(() => undefined);
      const pending = this.pendingChildren.find((x) => x.instance === child.instance);
      for (const rec of [c, pending]) {
        if (!rec) continue;
        rec.status = "cancelled";
        rec.event = "cancel";
        rec.path = [];
        rec.data = [];
        rec.timers = [];
        if (rec === c) await R.writeRecord(this.o.store, rec);
      }
    }
  }

  private async updateParent(r: InstanceRecord, status: R.ChildStatus, event?: string) {
    const parent = await R.readRecord(this.o.store, r.run, r.parent?.instance as string);
    R.setChildStatus(parent, r.instance, status, event);
    await this.checkpoint(parent);
  }

  /** The checkpoint: the record (and children spawned meanwhile) written; then, in replay mode, the check. */
  private async checkpoint(r: InstanceRecord) {
    // Style B: data is at rest only once the desired state is reconciled with it.
    if (this.isDesired(r.process) && r.status === "running") await this.runHandlers(r, r.path, this.o.clock());
    const children = this.pendingChildren;
    this.pendingChildren = [];
    for (const c of children) await R.writeRecord(this.o.store, c);
    await R.writeRecord(this.o.store, r);
    if (this.o.stats) this.o.stats.checkpoints++;
    if (this.o.replay) await this.replayEverything(r.run);
  }

  // ---- replay everything --------------------------------------------------------------------

  private async replayEverything(run: string) {
    const store = this.o.store as MemStore;
    if (this.o.stats) this.o.stats.replays++;
    const before = store.snapshot();
    // A fresh interpreter: nothing of this one's memory is shared; the clock has moved a little.
    const fresh = new Interpreter({ ...this.o, replay: false, stats: undefined, clock: () => this.o.clock() + 1 });
    for (const r of await R.listRecords(store, run)) {
      if (r.status !== "running") continue;
      await fresh.runHandlers(r, r.path, this.o.clock() + 1);
      for (const c of fresh.pendingChildren) await R.writeRecord(store, c);
      fresh.pendingChildren = [];
      await R.writeRecord(store, r);
      const loaded = await R.readRecord(store, run, r.instance);
      const a = canonicalJson(await fresh.evaluate(structuredClone(loaded), this.o.clock() + 1));
      const b = canonicalJson(await fresh.evaluate(structuredClone(loaded), this.o.clock() + 1));
      if (a !== b) throw new NonIdempotentError(`the trigger of ${r.instance} answers ${a}, then ${b}`);
    }
    const after = store.snapshot();
    const changed = [...new Set([...before.keys(), ...after.keys()])].filter((k) => before.get(k) !== after.get(k));
    if (changed.length) {
      const k = changed[0];
      throw new NonIdempotentError(
        `re-running the active handlers changed ${changed.join(", ")}:\n- ${before.get(k)}+ ${after.get(k)}`,
      );
    }
  }
}
