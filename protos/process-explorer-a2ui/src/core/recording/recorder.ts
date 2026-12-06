// PROTOTYPE the recorder: attached to a ProcessEngine, it writes the execution log (log.ts) as the
// engine runs. Every engine Run becomes an instance with a stable id (its process key, `Key#item`
// for a worker), so a log can drive a second execution: the replay layer performs the logged
// intents and forced events in the same states, at the same visits.
//
// FsmProcess transitions settle asynchronously, so a committed event becomes a step once the
// engine has settled (next macrotask), with the path it reached.
// biome-ignore-all lint/suspicious/noExplicitAny: the engine's runs and scopes are open-ended

import { performIntent } from "../engine/layers";
import type { Layer, ProcessEngine, Proposal, Run } from "../engine/runtime";
import type { Intent, World } from "../engine/types";
import type { ActionLine, Data, InstanceLine, LogLine, RunLine, StepLine } from "./log";

/** A JSON copy: what a log can hold. */
const json = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

interface Open {
  run: Run;
  id: string;
  proposal: Proposal;
  from: string[];
  at: number;
}

export interface RecorderHooks {
  /** Called when a run commits an event (before the engine moves). */
  onCommit?(run: Run): void;
}

export class Recorder {
  readonly lines: LogLine[] = [];
  ended = false;
  private ids = new Map<Run, string>();
  private byId = new Map<string, Run>();
  /** per instance, the JSON of each top-level data key as last logged */
  private seen = new Map<string, Map<string, string>>();
  private open: Open[] = [];
  private flushTimer?: ReturnType<typeof setTimeout>;
  private listeners = new Set<(line: LogLine) => void>();
  private restore: () => void;
  /** the clock starts at the first event, not while a loaded run waits for Continue */
  private t0?: number;

  constructor(
    readonly engine: ProcessEngine,
    private hooks: RecorderHooks = {},
  ) {
    const createRun = engine.createRun;
    engine.createRun = (opts) => this.adopt(createRun.call(engine, opts), opts);
    this.restore = () => {
      engine.createRun = createRun;
    };
  }

  /** Write the log's header and start the engine on `world`; the log ends when the root does. */
  start(header: Omit<RunLine, "type" | "version" | "startedAt" | "layers">, world: World) {
    const layers = Object.fromEntries(this.engine.layers.map((l) => [l.id, l.enabled]));
    this.emit({ type: "run", version: 1, startedAt: new Date().toISOString(), layers, ...header });
    this.engine.start(world);
    this.engine.root?.done.then(() => this.end("done"));
  }

  /** Stop recording: the engine creates runs unrecorded again. */
  dispose() {
    clearTimeout(this.flushTimer);
    this.restore();
    this.listeners.clear();
  }

  onLine(fn: (line: LogLine) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  idOf(run: Run): string | undefined {
    return this.ids.get(run);
  }
  runOf(instance: string): Run | undefined {
    return this.byId.get(instance);
  }

  /** Switch a layer, recorded. */
  setLayer(id: string, on: boolean) {
    const layer = this.engine.layer(id);
    if (!layer || layer.enabled === on) return;
    this.engine.setLayer(id, on);
    this.emit({ type: "layer", at: this.now(), id, on });
  }

  /** Fire `event` in `run` now, as the debugger does: recorded, and replayed on re-execution. */
  force(run: Run, event: string) {
    const id = this.ids.get(run);
    const leaf = run.leaf;
    if (!id || !leaf) return;
    this.emit({
      type: "action",
      at: this.now(),
      instance: id,
      path: leaf.path.slice(1),
      visit: run.visited.get(leaf.key) ?? 1,
      force: event,
    });
    run.force(event);
  }

  end(status: string) {
    if (this.ended) return;
    clearTimeout(this.flushTimer);
    this.flush();
    this.ended = true;
    this.emit({ type: "end", at: this.now(), status });
  }

  private emit(line: LogLine) {
    this.lines.push(line);
    for (const fn of this.listeners) fn(line);
  }

  private now() {
    return this.t0 === undefined ? 0 : Date.now() - this.t0;
  }

  private adopt(
    run: Run,
    opts: { config: any; label: string; parent?: Run; parentState?: string; item?: unknown },
  ) {
    const level = this.engine.level;
    const parent = opts.parent && this.ids.get(opts.parent);
    const def = parent
      ? (Object.entries(level.processes).find(([, c]) => c === opts.config)?.[0] ?? opts.config.key)
      : level.root.key;
    const item = parent ? opts.label.split(" · ").slice(1).join(" · ") || "item" : undefined;
    let id = parent ? `${def}#${item}` : def;
    for (let n = 2; this.byId.has(id); n++) id = `${def}#${item} (${n})`;
    this.ids.set(run, id);
    this.byId.set(id, run);
    const data = this.dataOf(run);
    this.seen.set(id, new Map(Object.entries(data).map(([k, v]) => [k, JSON.stringify(v)])));
    const line: InstanceLine = {
      type: "instance",
      at: this.now(),
      id,
      def,
      item,
      parent,
      spawnedIn: opts.parentState,
      data: json(data),
    };
    this.emit(line);

    const commit = run.commit.bind(run);
    run.commit = (p: Proposal) => {
      if (!p.entry || p.entry.active) {
        this.t0 ??= Date.now();
        this.open.push({ run, id, proposal: p, from: run.path.slice(1), at: this.now() });
        this.scheduleFlush();
        this.hooks.onCommit?.(run);
      }
      return commit(p);
    };
    const note = run.note.bind(run);
    run.note = (kind: string, text: string, extra?: any) => {
      note(kind, text, extra);
      const sig = extra?.signal;
      if (kind !== "signal" || sig?.type !== "intent") return;
      const entry = [...run.stack].reverse().find((e) => e.signals.includes(sig));
      if (entry)
        this.emit({
          type: "action",
          at: this.now(),
          instance: id,
          path: entry.path.slice(1),
          visit: run.visited.get(entry.key) ?? 1,
          intent: { name: sig.name, args: json(sig.args ?? []) },
        });
    };
    return run;
  }

  /** The data an instance shows: the world for the root, its item for a worker. */
  private dataOf(run: Run): Data {
    if (!run.parent) return (this.engine.world ?? {}) as Data;
    return run.item && typeof run.item === "object" ? (run.item as Data) : { item: run.item };
  }

  private scheduleFlush() {
    if (this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = undefined;
      this.flush();
    }, 0);
  }

  /** The committed events become steps, now that the engine has settled where they lead. */
  private flush() {
    const open = this.open;
    this.open = [];
    open.forEach((o, i) => {
      const next = open.slice(i + 1).find((n) => n.run === o.run);
      const to = next ? next.from : o.run.path.slice(1);
      const seen = this.seen.get(o.id) as Map<string, string>;
      const changes: StepLine["changes"] = [];
      for (const [key, value] of Object.entries(this.dataOf(o.run))) {
        const s = JSON.stringify(value);
        if (seen.get(key) === s) continue;
        seen.set(key, s);
        changes.push({ key, after: s === undefined ? undefined : JSON.parse(s) });
      }
      this.emit({
        type: "step",
        at: o.at,
        instance: o.id,
        event: o.proposal.event,
        by: o.proposal.by,
        facts: json(o.proposal.facts ?? {}),
        from: o.from,
        to,
        changes,
      });
    });
  }
}

/**
 * Replay: performs the logged actions of each state visit, in order, a moment after the state is
 * entered (after `delay`). Add it to the recorded engine's layers before the run starts.
 */
export function createReplayLayer({
  recorder,
  lines,
  intents,
  delay = () => Promise.resolve(),
}: {
  recorder: Recorder;
  lines: LogLine[];
  intents: Record<string, Intent>;
  delay?: () => Promise<void>;
}): Layer {
  const key = (instance: string, path: string[], visit: number) =>
    `${instance}|${path.join("/")}|${visit}`;
  const byVisit = new Map<string, ActionLine[]>();
  for (const a of lines) {
    if (a.type !== "action") continue;
    const k = key(a.instance, a.path, a.visit);
    byVisit.set(k, [...(byVisit.get(k) ?? []), a]);
  }
  return {
    id: "replay",
    label: "Replay",
    description:
      "Perform the logged user decisions and forced events, in the states and visits they were taken.",
    enabled: true,
    handlersFor: (s: any) => {
      const id = recorder.idOf(s.run);
      const mine = id
        ? byVisit.get(key(id, s.path.slice(1), s.run.visited.get(s.key) ?? 1))
        : undefined;
      return mine
        ? [
            async () => {
              await s.await(delay());
              for (const a of mine) {
                if (a.force) recorder.force(s.run, a.force);
                else if (a.intent) performIntent(s, intents, a.intent.name, a.intent.args);
              }
            },
          ]
        : [];
    },
  };
}
