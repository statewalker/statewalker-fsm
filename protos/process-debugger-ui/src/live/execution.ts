// PROTOTYPE a live execution: the process package's own engine (process-explorer-a2ui), with its
// actions, triggers, UI and autopilot layers, recorded as it runs (a2ui's Recorder writes the
// execution log) and, through the log, grown into a debugger run. A log can drive a second
// execution: a2ui's replay layer performs the logged intents and forced events in the same states,
// at the same visits, in place of the autopilot.
//
// The engine is held in debug mode by the debugger: `pause` holds every proposed event, `stepOne`
// lets one through, `resume` runs on.

import type { Run } from "@/multi/model";
import type { ProcessNode } from "@/process/model";
import {
  createActionsLayer,
  createAutopilotLayer,
  createTriggersLayer,
  createUiLayer,
} from "../../../process-explorer-a2ui/src/core/engine/layers.ts";
import {
  type Run as EngineRun,
  type Layer,
  ProcessEngine,
} from "../../../process-explorer-a2ui/src/core/engine/runtime.ts";
import type { ProcessPackage } from "../../../process-explorer-a2ui/src/core/engine/types.ts";
import {
  createReplayLayer,
  Recorder,
} from "../../../process-explorer-a2ui/src/core/recording/recorder.ts";
import { type LogLine, RunBuilder } from "./log";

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

export class Execution {
  readonly engine: ProcessEngine;
  readonly builder: RunBuilder;
  private recorder: Recorder;
  private listeners = new Set<() => void>();
  private stepRequested = false;
  private notifying = false;
  private engineTimer?: ReturnType<typeof setTimeout>;

  constructor(readonly options: ExecutionOptions) {
    const { pkg, level, pace, replay } = options;
    const h = pkg.handlers;
    const config = pkg.levels[level];
    this.builder = new RunBuilder(
      `exec:${options.name}`,
      `${replay ? "Re-run" : "Execution"} · ${options.name}`,
      options.defs,
      config.root.key,
    );
    const uiLayer = createUiLayer({ ui: h.ui, intents: h.intents });
    uiLayer.enabled = options.ui ?? false;
    const layers: Layer[] = [
      createActionsLayer(
        h.actions(pkg.createServices({ delay: (units: number) => sleep(pace * units) })),
      ),
      createTriggersLayer(h.triggers),
      uiLayer,
      createAutopilotLayer({
        script: h.autopilot,
        intents: h.intents,
        delay: () => sleep(pace * 3),
        enabled: options.autopilot && !replay,
      }),
    ];
    this.engine = new ProcessEngine({ level: config, layers });
    this.recorder = new Recorder(this.engine, { onCommit: (run) => this.committed(run) });
    if (replay)
      layers.push(
        createReplayLayer({
          recorder: this.recorder,
          lines: replay.lines,
          intents: h.intents,
          delay: () => sleep(pace * 3),
        }),
      );
    this.recorder.onLine((line) => {
      this.builder.add(line);
      this.changedSoon();
    });
    // held events, layer switches, ended runs: the debugger hears of them, at most every 50 ms
    this.engine.onChange(() => {
      this.engineTimer ??= setTimeout(() => {
        this.engineTimer = undefined;
        this.changed();
      }, 50);
    });
    // loaded as a debugger loads a program: paused, the start held until Continue or Step
    this.engine.pause();
    this.recorder.start(
      {
        package: options.pkgKey,
        level,
        levelId: config.id,
        title: `${pkg.title} · ${config.name}`,
        pace,
        replayOf: replay?.name,
      },
      pkg.newWorld(),
    );
  }

  get run(): Run {
    return this.builder.run;
  }
  get lines(): LogLine[] {
    return this.recorder.lines;
  }
  get ended() {
    return this.recorder.ended;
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
  /** Lines come in bursts (a flush writes several steps): one update per burst. */
  private changedSoon() {
    if (this.notifying) return;
    this.notifying = true;
    queueMicrotask(() => {
      this.notifying = false;
      this.changed();
    });
  }
  /** A run committed an event: a requested single step is used up, the other runs hold again. */
  private committed(run: EngineRun) {
    if (!this.stepRequested) return;
    this.stepRequested = false;
    for (const r of this.engine.runs.values()) if (r !== run) r.stepping = false;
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
    const held = runs
      .filter((r) => r.pending.length)
      .sort((a, b) => a.pending[0].at - b.pending[0].at)[0];
    if (held) held.step();
    else {
      this.stepRequested = true;
      for (const r of runs) r.stepping = true;
    }
    this.changed();
  };
  /** Fire `event` in `instance` now, as the debugger does: recorded, and replayed on re-execution. */
  force = (instance: string, event: string) => {
    const run = this.recorder.runOf(instance);
    if (run) this.recorder.force(run, event);
  };
  setAutopilot = (on: boolean) => {
    this.recorder.setLayer("autopilot", on);
    this.changed();
  };
  /** Mount the process's widgets (for the process UI window), or take them down. */
  setUi = (on: boolean) => {
    this.recorder.setLayer("ui", on);
    this.changed();
  };
  stop = () => {
    this.engine.stopAll();
    this.recorder.end("stopped");
  };

  /** Events proposed and held by the paused engine. */
  held(): Held[] {
    return [...this.engine.runs.values()].flatMap((r) =>
      r.pending.map((p) => ({
        instance: this.recorder.idOf(r) ?? r.id,
        event: p.event || "start",
        by: p.by,
      })),
    );
  }
  /** The engine run behind an instance id. */
  engineRun(instance: string): EngineRun | undefined {
    return this.recorder.runOf(instance);
  }
  /** Events the instance's current states can take (to force one). */
  candidates(instance: string): string[] {
    const run = this.recorder.runOf(instance);
    return run && run.status === "running" ? run.candidates().map((c) => c.event) : [];
  }
}
