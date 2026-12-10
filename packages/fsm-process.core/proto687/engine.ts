// PROTOTYPE (#687, triggers). The trigger part of the engine: arms a leaf's triggers at its entry
// (checkpoint), re-evaluates the triggers a change may affect, re-arms every trigger on load, and
// wakes for the clock. It holds nothing between events that a reload cannot rebuild: the deps and
// wake-up times are recomputed by evaluating, the records and cursors are in the store.
import { affects, type DataKey, folderPattern, parseKey } from "./keys.ts";
import type { KvOp, KvPort } from "./kv.ts";
import { type DataChange, dataOps, listData, readData } from "./run-data.ts";
import {
  disarmOp,
  type EventRecord,
  eventOp,
  readEvents,
  readRecords,
  recordOp,
  type TriggerRecord,
} from "./trigger-records.ts";
import {
  type EvalInput,
  type EvalResult,
  evaluateTrigger,
  type Proposal,
  type Snapshot,
  type TriggerDef,
} from "./triggers.ts";

/** Where trigger code runs: in the engine's isolate, or in a Worker Loader isolate over RPC. */
export interface Evaluator {
  /** The trigger's definition, to know its watches (declared) or that it is tracked. */
  def(name: string): TriggerDef;
  evaluate(name: string, input: EvalInput): Promise<EvalResult>;
}

export const localEvaluator = (triggers: Record<string, TriggerDef>): Evaluator => ({
  def: (name) => {
    const def = triggers[name];
    if (!def) throw new Error(`no trigger ${name}`);
    return def;
  },
  evaluate: (name, input) => evaluateTrigger(triggers[name], input),
});

/** How the engine decides what to re-evaluate on a change. */
export type Strategy = "deps" | "all";

export type EngineOptions = {
  kv: KvPort;
  evaluator: Evaluator;
  now: () => number;
  /** Arms the host's one alarm at the earliest wake-up time (undefined: none). */
  setAlarm?: (time: number | undefined) => void;
  /** Called for each committed event (the prototype stops at the event: no transition). */
  onEvent?: (event: EventRecord) => void;
  strategy?: Strategy;
};

type Armed = { record: TriggerRecord; deps: DataKey[]; wakes: number[] };

export class TriggerEngine {
  readonly stats = { evaluations: 0, reads: 0, events: 0 };
  private armed = new Map<string, Armed>();
  private eventCount = 0;
  private queue: Promise<void> = Promise.resolve();

  constructor(readonly options: EngineOptions) {}

  /** One thing at a time: evaluations never interleave with writes. */
  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const p = this.queue.then(fn);
    this.queue = p.then(
      () => {},
      () => {},
    );
    return p;
  }

  /**
   * Re-arms after a reload (or a first start): reads the records, evaluates every armed trigger
   * against the current data. A change made while unloaded is seen here.
   */
  load(): Promise<void> {
    return this.serial(async () => {
      this.armed.clear();
      this.eventCount = (await readEvents(this.options.kv)).length;
      for (const record of await readRecords(this.options.kv)) {
        this.armed.set(record.id, { record, deps: [], wakes: [] });
      }
      for (const id of [...this.armed.keys()]) await this.evaluate(id);
      this.alarm();
    });
  }

  /**
   * A leaf entry: its triggers, with the visit's state data. Writes the records (and each
   * subscription's initial cursor) in one batch, the leaf entry's checkpoint, then evaluates.
   */
  arm(leaf: string, visit: number, triggers: string[], extra: DataChange[] = []): Promise<void> {
    return this.serial(async () => {
      const state = { enteredAt: this.options.now() };
      const records: TriggerRecord[] = [];
      for (const [i, trigger] of triggers.entries()) {
        const record: TriggerRecord = { id: `${leaf}#${i}`, trigger, visit, state };
        const def = this.options.evaluator.def(trigger);
        if (def.kind === "subscribe") {
          const r = await this.options.evaluator.evaluate(trigger, {
            ...(await this.input(record, def)),
            init: true,
          });
          record.seen = r.seen;
        }
        records.push(record);
      }
      await this.options.kv.batch([...dataOps(extra), ...records.map(recordOp)]);
      for (const record of records) this.armed.set(record.id, { record, deps: [], wakes: [] });
      for (const record of records) await this.evaluate(record.id);
      this.alarm();
    });
  }

  /** A leaf exit: its triggers' records go (in the transition's batch, in the real engine). */
  disarm(leaf: string): Promise<void> {
    return this.serial(async () => {
      const ids = [...this.armed.keys()].filter((id) => id.startsWith(`${leaf}#`));
      await this.options.kv.batch(ids.map(disarmOp));
      for (const id of ids) this.armed.delete(id);
      this.alarm();
    });
  }

  /** A write the engine makes itself (variables, files, shared, forms, children's ends). */
  write(changes: DataChange[]): Promise<void> {
    return this.serial(async () => {
      await this.options.kv.batch(dataOps(changes));
      await this.changed(changes.map((c) => c.key));
    });
  }

  /** A change the engine did not make (a watcher saw it): re-evaluate what it may affect. */
  notify(keys: DataKey[]): Promise<void> {
    return this.serial(() => this.changed(keys));
  }

  /** The alarm rang (or any event arrived): evaluate the triggers whose wake-up time has come. */
  tick(): Promise<void> {
    return this.serial(async () => {
      const now = this.options.now();
      for (const [id, a] of [...this.armed]) {
        if (a.wakes.some((t) => t <= now)) await this.evaluate(id);
      }
      this.alarm();
    });
  }

  /** The keys a host should watch for outside writes (Node fs.watch, a FileSystemObserver). */
  watched(): DataKey[] {
    return [...new Set([...this.armed.values()].flatMap((a) => a.deps))];
  }

  get size() {
    return this.armed.size;
  }

  private async changed(keys: DataKey[]) {
    for (const [id, a] of [...this.armed]) {
      if (!this.armed.has(id)) continue;
      const hit =
        this.options.strategy === "all" || keys.some((k) => a.deps.some((d) => affects(k, d)));
      if (hit) await this.evaluate(id);
    }
    this.alarm();
  }

  private alarm() {
    const times = [...this.armed.values()].flatMap((a) => a.wakes);
    this.options.setAlarm?.(times.length ? Math.min(...times) : undefined);
  }

  /** What an evaluation is given: the snapshot of a declared trigger's watches, or a reader. */
  private async input(record: TriggerRecord, def: TriggerDef): Promise<EvalInput> {
    const { kv } = this.options;
    const base = { now: this.options.now(), state: record.state, seen: record.seen };
    if (!def.watch) {
      return {
        ...base,
        reader: {
          get: (k) => {
            this.stats.reads++;
            return readData(kv, k);
          },
          list: (f) => {
            this.stats.reads++;
            return listData(kv, f);
          },
        },
      };
    }
    const snapshot: Snapshot = { values: {}, lists: {} };
    for (const w of def.watch) {
      if (w === "clock" || w.startsWith("state:")) continue;
      this.stats.reads++;
      if (w.endsWith(":*")) {
        const kind = w.slice(0, -1);
        const entries = await listData(kv, kind);
        snapshot.lists[w] = entries;
        for (const e of entries) snapshot.values[`${kind}${e.name}`] = await readData(kv, `${kind}${e.name}`);
      } else if (w.endsWith("/*")) {
        snapshot.lists[w] = await listData(kv, w.slice(0, -1));
      } else {
        snapshot.values[w] = await readData(kv, w);
      }
    }
    return { ...base, snapshot };
  }

  private async evaluate(id: string): Promise<void> {
    const a = this.armed.get(id);
    if (!a) return;
    const def = this.options.evaluator.def(a.record.trigger);
    this.stats.evaluations++;
    const result = await this.options.evaluator.evaluate(a.record.trigger, await this.input(a.record, def));
    a.deps = result.deps;
    a.wakes = result.wakes;
    if (result.event) await this.commit(a, result.event, result.seen);
  }

  /**
   * An event leaves its leaf: the event record and the leaf's disarmed triggers in one batch (the
   * transition's commit, in the real engine). A crash before it and a re-evaluation give the same
   * event; after it, the leaf is gone. A trigger that stayed (an internal event) would store its
   * advanced cursor in this batch instead.
   */
  private async commit(a: Armed, proposal: Proposal, _seen: unknown) {
    const leaf = a.record.id.slice(0, a.record.id.lastIndexOf("#"));
    const event: EventRecord = { n: ++this.eventCount, id: a.record.id, proposal, at: this.options.now() };
    const ids = [...this.armed.keys()].filter((id) => id.startsWith(`${leaf}#`));
    const ops: KvOp[] = [eventOp(event), ...ids.map(disarmOp)];
    await this.options.kv.batch(ops);
    for (const id of ids) this.armed.delete(id);
    this.stats.events++;
    this.options.onEvent?.(event);
  }
}

/** Maps a path changed in a host folder (`files/inbox/a.txt`) to its data key. */
export const fileKey = (relative: string) => `file:/${relative.replace(/^\/+/, "")}`;
export { folderPattern, parseKey };
