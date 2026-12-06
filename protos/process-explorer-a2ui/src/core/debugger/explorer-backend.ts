// PROTOTYPE the explorer backend: loads a process package (one of its catalog) into the engine, streams the explorer's
// screens to the view as A2UI surfaces, and handles the actions the view sends back. It never
// touches the DOM; everything it knows about the view arrives as an action, everything it shows
// leaves as a message on the channel.
//
//   surfaces   toolbar (top) · debugger (left) · chart (centre) · workspace (bottom) · inspector (right)
//              chart and inspector exist only while the "Process chart" layer is on.
//   actions    dbg.*   process choice, execution control, selection, breakpoints, layers, model edits
//              intent  a process widget's control: routed to its mount's intent
//   log        every run is recorded (core/recording): `log` holds the lines of the current one

import type { BackendChannel } from "../../a2ui/channel";
import type { ClientAction } from "../../a2ui/protocol";
import { SurfaceWriter } from "../../a2ui/surface-writer";
import { type LayerFlags, loadProcess, uiLayerOf } from "../engine/load";
import type { ProcessEngine } from "../engine/runtime";
import type { ProcessPackage } from "../engine/types";
import type { LogLine } from "../recording/log";
import { Recorder } from "../recording/recorder";
import {
  chartView,
  debuggerView,
  inspectorView,
  modelJson,
  PRESETS,
  pausedRuns,
  toolbarView,
  type ViewContext,
  type ViewState,
  workspaceView,
} from "./views";

/** The packages the explorer can launch, by key (the key is what `?process=` names). */
export type Catalog = Record<string, ProcessPackage>;

export interface BackendOptions {
  /** The catalog key loaded first; the catalog's first package when absent or unknown. */
  process?: string;
  level?: number;
  /** Start the process (paused) as soon as it is loaded. */
  autostart?: boolean;
  layers?: LayerFlags;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class ExplorerBackend {
  engine!: ProcessEngine;
  view: ViewState = { pace: 150, level: 0, tab: "state", flash: "", toggles: new Map() };
  private layerFlags: LayerFlags;
  private send: BackendChannel["send"];
  private toolbar: SurfaceWriter;
  private debugger: SurfaceWriter;
  private workspace: SurfaceWriter;
  private chart?: SurfaceWriter;
  private inspector?: SurfaceWriter;
  private seededModels = new Set<string>();
  private timer?: ReturnType<typeof setTimeout>;
  private offEngine?: () => void;
  private offActions: () => void;
  private process: string;
  private recorder?: Recorder;

  constructor(
    private catalog: Catalog,
    channel: BackendChannel,
    private options: BackendOptions = {},
  ) {
    this.process =
      options.process && catalog[options.process] ? options.process : Object.keys(catalog)[0];
    this.send = channel.send;
    // Opening state: the app's layers on (no chart), the process loaded paused, as a debugger
    // loads a program: Resume (F8) runs it.
    this.layerFlags = options.layers ?? {
      viz: false,
      actions: true,
      triggers: true,
      ui: true,
      autopilot: true,
    };
    this.toolbar = new SurfaceWriter(this.send, "toolbar", "top");
    this.debugger = new SurfaceWriter(this.send, "debugger", "left", "Debugger");
    this.workspace = new SurfaceWriter(this.send, "workspace", "bottom", "Process UI");
    this.offActions = channel.onAction((a) => this.onAction(a));
    this.load(options.level ?? this.pkg.levels.length - 1);
  }

  private get pkg(): ProcessPackage {
    return this.catalog[this.process];
  }

  /** Launch another package of the catalog: a new engine at its deepest level, the view's choices kept. */
  launch(process: string) {
    if (!this.catalog[process] || process === this.process) return;
    this.process = process;
    this.view.toggles.clear();
    this.load(this.pkg.levels.length - 1);
  }

  /** The log of the current run (empty before the first start). */
  get log(): LogLine[] {
    return this.recorder?.lines ?? [];
  }

  dispose() {
    clearTimeout(this.timer);
    this.recorder?.dispose();
    this.offEngine?.();
    this.offActions();
    this.engine.stopAll();
  }

  private ctx(): ViewContext {
    const processes = Object.entries(this.catalog).map(([value, p]) => ({ value, label: p.title }));
    return {
      engine: this.engine,
      view: this.view,
      pkg: this.pkg,
      processes,
      process: this.process,
    };
  }

  load(level: number) {
    this.recorder?.dispose();
    this.recorder = undefined;
    this.offEngine?.();
    this.engine?.stopAll();
    this.view.level = level;
    this.seededModels.clear();
    this.engine = loadProcess(this.pkg, {
      level,
      layers: this.layerFlags,
      delay: (units) => sleep(this.view.pace * units),
      autopilotDelay: () => sleep(this.view.pace * 3),
    });
    this.offEngine = this.engine.onChange(() => this.schedule());
    if (this.options.autostart !== false) this.restart();
    else this.schedule();
  }

  /** (Re)start in debug mode: the first event waits for Resume or Step. */
  restart() {
    this.view.inspect = undefined;
    this.view.event = undefined;
    this.view.flash = "";
    for (const id of [...this.view.toggles.keys()])
      if (!id.startsWith("sec:")) this.view.toggles.delete(id); // keep folded sections
    this.engine.pause();
    this.recorder?.dispose();
    this.recorder = new Recorder(this.engine);
    const level = this.pkg.levels[this.view.level];
    this.recorder.start(
      {
        package: this.process,
        level: this.view.level,
        levelId: level.id,
        title: `${this.pkg.title} · ${level.name}`,
        pace: this.view.pace,
      },
      this.pkg.newWorld(),
    );
  }

  private schedule() {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.render();
    }, 16);
  }

  /** Re-author every surface; the writers send only what changed. */
  render() {
    const { engine, view } = this;
    // A new breakpoint hit: select the paused run and show its held events.
    const hit = engine.lastBreak;
    if (hit && hit !== view.seenBreak) {
      view.seenBreak = hit;
      engine.selectedRunId = hit.runId;
      view.inspect = undefined;
      view.toggles.set("sec:events", true);
    }
    const viz = Boolean(engine.layer("viz")?.enabled);
    if (viz && !this.chart) {
      this.chart = new SurfaceWriter(this.send, "chart", "center", "Process chart");
      this.inspector = new SurfaceWriter(this.send, "inspector", "right", "Inspector");
      this.seededModels.clear();
    } else if (!viz && this.chart) {
      this.chart.delete();
      this.inspector?.delete();
      this.chart = this.inspector = undefined;
    }
    const ctx = this.ctx();
    this.toolbar.render(toolbarView(ctx));
    this.debugger.render(debuggerView(ctx));
    this.workspace.render(workspaceView(ctx));
    if (this.chart && this.inspector) {
      this.chart.render(chartView(ctx));
      const run = engine.selected;
      if (run && !this.seededModels.has(run.id)) {
        this.seededModels.add(run.id);
        this.inspector.setData(`/model/${run.id}`, modelJson(run));
      }
      this.inspector.render(inspectorView(ctx));
    }
  }

  private setLayers(flags: LayerFlags) {
    for (const [id, enabled] of Object.entries(flags)) {
      if (this.recorder) this.recorder.setLayer(id, Boolean(enabled));
      else this.engine.setLayer(id, Boolean(enabled));
    }
    this.layerFlags = Object.fromEntries(this.engine.layers.map((l) => [l.id, l.enabled]));
  }

  onAction({ action: { name, context: c } }: ClientAction) {
    const { engine, view } = this;
    const run = typeof c.run === "string" ? engine.runs.get(c.run) : undefined;
    const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));
    switch (name) {
      case "intent":
        return this.intent(c);
      case "dbg.process":
        this.launch(str(c.value));
        break;
      case "dbg.level":
        if (c.value) this.load(Number(c.value));
        break;
      case "dbg.layers": {
        const on = new Set(c.value as string[]);
        this.setLayers(Object.fromEntries(engine.layers.map((l) => [l.id, on.has(l.id)])));
        break;
      }
      case "dbg.preset":
        if (PRESETS[str(c.value)]) this.setLayers(PRESETS[str(c.value)]);
        break;
      case "dbg.pace":
        view.pace = Number(c.value);
        break;
      case "dbg.restart":
        this.restart();
        break;
      case "dbg.resumeAll":
        engine.resume();
        break;
      case "dbg.pauseAll":
        engine.pause();
        break;
      case "dbg.toggleRun":
        if (engine.root?.status === "running")
          engine.paused || pausedRuns(engine).length ? engine.resume() : engine.pause();
        break;
      case "dbg.step":
        engine.selected?.step();
        break;
      case "dbg.bpActive":
        engine.setBreakpointsActive(!engine.breakpointsActive);
        break;
      case "dbg.toggle": // the view sends what it shows now: `open`
        view.toggles.set(str(c.id), !c.open);
        break;
      case "dbg.select":
        view.inspect = undefined;
        if (run) engine.select(run.id);
        break;
      case "dbg.tab":
        view.tab = str(c.value);
        break;
      case "dbg.release": {
        const p = run?.pending.find((x) => x.id === c.proposal);
        if (p) run?.commit(p);
        break;
      }
      case "dbg.force":
        if (run && this.recorder) this.recorder.force(run, str(c.event));
        else run?.force(str(c.event));
        break;
      case "dbg.resume":
        run?.resume();
        break;
      case "dbg.bp":
        engine.toggleBreakpoint(c.chartPath ? `${c.chartPath}/${c.key}` : str(c.path));
        break;
      case "dbg.edge": {
        const p = c.proposal ? run?.pending.find((x) => x.id === c.proposal) : undefined;
        if (p) run?.commit(p);
        else {
          view.event = str(c.event);
          view.toggles.set("sec:events", true);
        }
        break;
      }
      case "dbg.workers": {
        const first = run?.children.find((w) => w.parentState === c.key);
        if (first) engine.select(first.id);
        break;
      }
      case "dbg.inspect":
        if (run) this.inspect(run.id, c.chartPath ? `${c.chartPath}/${c.key}` : str(c.path));
        break;
      case "dbg.applyModel":
        this.applyModel(run?.parent !== undefined, str(c.value));
        break;
    }
    this.schedule();
  }

  private inspect(runId: string, pathStr: string) {
    const { engine, view } = this;
    const run = engine.runs.get(runId);
    if (!run) return;
    const path = pathStr.split("/");
    view.inspect = { runId, path };
    engine.selectedRunId = runId;
    // Open the state's panel (and its parents') and its branch of the tree, with the workers above it.
    for (let i = 2; i <= path.length; i++)
      view.toggles.set(`p:${run.id}:${path.slice(0, i).join("/")}`, true);
    for (let i = 2; i < path.length; i++)
      view.toggles.set(`t:${run.id}:${path.slice(0, i).join("/")}`, true);
    for (let r = run; r.parent; r = r.parent) {
      view.toggles.set(`w:${r.id}`, true);
      view.toggles.set(
        `t:${r.parent.id}:${r.parent.path.slice(0, r.parent.path.indexOf(r.parentState ?? "") + 1).join("/")}`,
        true,
      );
    }
    view.tab = "state";
    engine.changed();
  }

  private applyModel(isSubProcess: boolean, json: string) {
    try {
      const config = JSON.parse(json);
      const level = this.pkg.levels[this.view.level];
      if (isSubProcess) level.processes[config.key] = config;
      else level.root = config;
      this.load(this.view.level);
    } catch (error) {
      this.view.flash = `Model not applied: ${(error as Error).message}`;
    }
  }

  /** A process widget's control: its intent, with the control's value appended (arrays spread). */
  private intent(c: Record<string, unknown>) {
    const name = String(c.intent);
    const value = c.value;
    const args = [
      ...((c.args as unknown[]) ?? []),
      ...(value === undefined ? [] : Array.isArray(value) ? value : [value]),
    ];
    if (name === "steer" && !String(value ?? "").trim()) return;
    const mount = uiLayerOf(this.engine).mounted.find((m) => m.id === c.mount);
    // Widgets shown after the run ended have no state to report to: their intents only edit the world.
    const intents = this.pkg.handlers.intents as Record<
      string,
      (w: unknown, ...a: unknown[]) => { error?: string } | undefined
    >;
    const result = mount
      ? mount.intent(name, ...args)
      : intents[name]?.(this.engine.world, ...args);
    this.view.flash = result?.error ?? "";
    if (typeof c.clear === "string") this.workspace.setData(c.clear, "");
    this.engine.changed();
    this.schedule();
  }
}
