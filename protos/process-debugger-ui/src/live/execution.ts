// PROTOTYPE a live execution: the process package's own engine (process-explorer-a2ui), with its
// actions, triggers, UI and autopilot layers, recorded as it runs into an execution log and, through
// the log, into a debugger run. Every engine Run becomes an instance with a stable id (its process
// key, `#item` for a worker), so a log can drive a second execution: the replay layer performs the
// logged intents and forced events in the same states, at the same visits, in place of the autopilot.
//
// The engine is held in debug mode by the debugger: `pause` holds every proposed event, `stepOne`
// lets one through, `resume` runs on. FsmProcess transitions settle asynchronously, so a committed
// event becomes a step once the engine has settled (next macrotask), with the path it reached.
// biome-ignore-all lint/suspicious/noExplicitAny: the engine's runs and scopes are open-ended

import type { Run } from "@/multi/model";
import type { Data, ProcessNode } from "@/process/model";
import { createActionsLayer, createAutopilotLayer, createTriggersLayer, createUiLayer, performIntent } from "../../../process-explorer-a2ui/src/core/engine/layers.ts";
import { type Run as EngineRun, type Layer, ProcessEngine, type Proposal } from "../../../process-explorer-a2ui/src/core/engine/runtime.ts";
import type { ProcessPackage } from "../../../process-explorer-a2ui/src/core/engine/types.ts";
import { type ActionLine, type InstanceLine, type LogLine, RunBuilder, type StepLine } from "./log";

export interface ExecutionOptions {
  /** the log's name (also the run's id suffix) */
  name: string;
  pkgKey: string;
  pkg: ProcessPackage;
  level: number;
  /** the debugger definitions of that level (see hfsm.ts) */
  defs: Record<string, ProcessNode>;
  autopilot: boolean;
  /** the UI layer: widgets mounted for the process UI window (off until the debugger activates it) */
  ui?: boolean;
  /** ms per unit of fake work; 0 runs as fast as the engine goes */
  pace: number;
  /** a log to execute again: its actions replace the autopilot */
  replay?: { name: string; lines: LogLine[] };
}

export interface Held {
  instance: string;
  event: string;
  by: string;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
/** A JSON copy: what a log can hold. */
const json = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

interface Open {
  run: EngineRun;
  id: string;
  proposal: Proposal;
  from: string[];
  at: number;
}

export class Execution {
  readonly engine: ProcessEngine;
  readonly lines: LogLine[] = [];
  readonly builder: RunBuilder;
  ended = false;
  private ids = new Map<EngineRun, string>();
  private byId = new Map<string, EngineRun>();
  /** per instance, the JSON of each top-level data key as last logged */
  private seen = new Map<string, Map<string, string>>();
  private open: Open[] = [];
  private flushTimer?: ReturnType<typeof setTimeout>;
  private listeners = new Set<() => void>();
  private stepRequested = false;
  private engineTimer?: ReturnType<typeof setTimeout>;
  /** the clock starts at the first event, not while the loaded execution waits for Continue */
  private t0?: number;

  constructor(readonly options: ExecutionOptions) {
    const { pkg, level, pace, replay } = options;
    const h = pkg.handlers;
    const config = pkg.levels[level];
    this.builder = new RunBuilder(`exec:${options.name}`, `${replay ? "Re-run" : "Execution"} · ${options.name}`, options.defs, config.root.key);
    const uiLayer = createUiLayer({ ui: h.ui, intents: h.intents });
    uiLayer.enabled = options.ui ?? false;
    const layers: Layer[] = [
      createActionsLayer(h.actions(pkg.createServices({ delay: (units: number) => sleep(pace * units) }))),
      createTriggersLayer(h.triggers),
      uiLayer,
      createAutopilotLayer({ script: h.autopilot, intents: h.intents, delay: () => sleep(pace * 3), enabled: options.autopilot && !replay }),
    ];
    if (replay) layers.push(this.replayLayer(replay.lines.filter((l): l is ActionLine => l.type === "action")));
    this.engine = new ProcessEngine({ level: config, layers });
    const createRun = this.engine.createRun.bind(this.engine);
    this.engine.createRun = (opts) => this.adopt(createRun(opts), opts);
    // held events, layer switches, ended runs: the debugger hears of them, at most every 50 ms
    this.engine.onChange(() => {
      this.engineTimer ??= setTimeout(() => {
        this.engineTimer = undefined;
        this.changed();
      }, 50);
    });
    this.emit({
      type: "run",
      version: 1,
      package: options.pkgKey,
      level,
      levelId: config.id,
      title: `${pkg.title} · ${config.name}`,
      startedAt: new Date().toISOString(),
      autopilot: options.autopilot && !replay,
      pace,
      replayOf: replay?.name,
    });
    // loaded as a debugger loads a program: paused, the start held until Continue or Step
    this.engine.pause();
    this.engine.start(pkg.newWorld());
    this.engine.root?.done.then(() => this.end("done"));
  }

  get run(): Run {
    return this.builder.run;
  }
  get paused() {
    return this.engine.paused;
  }

  onUpdate(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private changed() {
    for (const fn of this.listeners) fn();
  }
  private emit(line: LogLine) {
    this.lines.push(line);
    this.builder.add(line);
  }
  private now() {
    return this.t0 === undefined ? 0 : Date.now() - this.t0;
  }

  // ── control ──
  pause = () => {
    this.engine.pause();
    this.changed();
  };
  resume = () => {
    this.engine.resume();
    this.changed();
  };
  /** Let one event through: the oldest held one, else the next any run proposes. */
  stepOne = () => {
    const runs = [...this.engine.runs.values()].filter((r) => r.status === "running");
    const held = runs.filter((r) => r.pending.length).sort((a, b) => a.pending[0].at - b.pending[0].at)[0];
    if (held) held.step();
    else {
      this.stepRequested = true;
      for (const r of runs) r.stepping = true;
    }
    this.changed();
  };
  /** Fire `event` in `instance` now, as the debugger does: recorded, and replayed on re-execution. */
  force = (instance: string, event: string) => {
    const run = this.byId.get(instance);
    const leaf = run?.leaf;
    if (!run || !leaf) return;
    this.emit({ type: "action", at: this.now(), instance, path: leaf.path.slice(1), visit: run.visited.get(leaf.key) ?? 1, force: event });
    run.force(event);
  };
  setAutopilot = (on: boolean) => {
    this.engine.setLayer("autopilot", on);
    this.emit({ type: "autopilot", at: this.now(), on });
    this.changed();
  };
  /** Mount the process's widgets (for the process UI window), or take them down. */
  setUi = (on: boolean) => {
    this.engine.setLayer("ui", on);
    this.changed();
  };
  stop = () => {
    this.engine.stopAll();
    this.end("stopped");
  };

  /** Events proposed and held by the paused engine. */
  held(): Held[] {
    return [...this.engine.runs.values()].flatMap((r) => r.pending.map((p) => ({ instance: this.ids.get(r) ?? r.id, event: p.event || "start", by: p.by })));
  }
  /** The engine run behind an instance id. */
  engineRun(instance: string): EngineRun | undefined {
    return this.byId.get(instance);
  }
  /** Events the instance's current states can take (to force one). */
  candidates(instance: string): string[] {
    const run = this.byId.get(instance);
    return run && run.status === "running" ? run.candidates().map((c) => c.event) : [];
  }

  // ── recording ──
  private adopt(run: EngineRun, opts: { config: any; label: string; parent?: EngineRun; parentState?: string; item?: unknown }) {
    const level = this.engine.level;
    const parent = opts.parent && this.ids.get(opts.parent);
    const def = parent ? (Object.entries(level.processes).find(([, c]) => c === opts.config)?.[0] ?? opts.config.key) : level.root.key;
    const item = parent ? opts.label.split(" · ").slice(1).join(" · ") || "item" : undefined;
    let id = parent ? `${def}#${item}` : def;
    for (let n = 2; this.byId.has(id); n++) id = `${def}#${item} (${n})`;
    this.ids.set(run, id);
    this.byId.set(id, run);
    const data = this.dataOf(run);
    this.seen.set(id, new Map(Object.entries(data).map(([k, v]) => [k, JSON.stringify(v)])));
    const line: InstanceLine = { type: "instance", at: this.now(), id, def, item, parent, spawnedIn: opts.parentState, data: json(data) };
    this.emit(line);

    const commit = run.commit.bind(run);
    run.commit = (p: Proposal) => {
      if (!p.entry || p.entry.active) {
        this.t0 ??= Date.now();
        this.open.push({ run, id, proposal: p, from: run.path.slice(1), at: this.now() });
        this.scheduleFlush();
        if (this.stepRequested) {
          this.stepRequested = false;
          for (const r of this.engine.runs.values()) if (r !== run) r.stepping = false;
        }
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
    this.changed();
    return run;
  }

  /** The data an instance shows: the world for the root, its item for a worker. */
  private dataOf(run: EngineRun): Data {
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
      this.emit({ type: "step", at: o.at, instance: o.id, event: o.proposal.event, by: o.proposal.by, facts: json(o.proposal.facts ?? {}), from: o.from, to, changes });
    });
    this.changed();
  }

  private end(status: string) {
    if (this.ended) return;
    clearTimeout(this.flushTimer);
    this.flush();
    this.ended = true;
    this.emit({ type: "end", at: this.now(), status });
    this.changed();
  }

  /** Performs the logged actions of each state visit, in order, a moment after the state is entered. */
  private replayLayer(actions: ActionLine[]): Layer {
    const key = (instance: string, path: string[], visit: number) => `${instance}|${path.join("/")}|${visit}`;
    const byVisit = new Map<string, ActionLine[]>();
    for (const a of actions) {
      const k = key(a.instance, a.path, a.visit);
      byVisit.set(k, [...(byVisit.get(k) ?? []), a]);
    }
    const intents = this.options.pkg.handlers.intents;
    return {
      id: "replay",
      label: "Replay",
      description: "Perform the logged user decisions and forced events, in the states and visits they were taken.",
      enabled: true,
      handlersFor: (s: any) => {
        const id = this.ids.get(s.run);
        const mine = id ? byVisit.get(key(id, s.path.slice(1), s.run.visited.get(s.key) ?? 1)) : undefined;
        return mine
          ? [
              async () => {
                await s.await(sleep(this.options.pace * 3));
                for (const a of mine) {
                  if (a.force) this.force(a.instance, a.force);
                  else if (a.intent) performIntent(s, intents, a.intent.name, a.intent.args);
                }
              },
            ]
          : [];
      },
    };
  }
}
