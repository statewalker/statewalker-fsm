// PROTOTYPE process store: the real engine and product-report package from the explorer prototype
// (fake services over invented fixtures), wrapped for React. Every layout reads the same store;
// only how it arranges the pieces differs.
//
// Besides the engine it keeps a conversation feed: stage changes, worker waves, user stops, the
// report and the delivery become entries the chat renders as generative UI (assistant-ui tool
// calls). Entries are pointers (a state key, a run id); the widgets read live data from the store.

import { useSyncExternalStore } from "react";
import { loadProcess } from "../../../process-explorer/src/engine/load.js";
import { configAt, stateLabelOf } from "../../../process-explorer/src/engine/runtime.js";
import { productReport as pkg } from "../../../process-explorer/src/product-report/index.js";

// biome-ignore lint/suspicious/noExplicitAny: the engine is untyped JS; the prototype reads it loosely
export type Any = any;

export type FeedEntry =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; text: string }
  | {
      id: string;
      role: "assistant";
      tool: "stage";
      args: { stage: string };
      text?: string;
    }
  | {
      id: string;
      role: "assistant";
      tool: "workers";
      args: { stage: string; state: string; wave: number; from: number };
    }
  | {
      id: string;
      role: "assistant";
      tool: "askUser";
      args: { state: string; visit: number };
      result?: { event: string };
    }
  | { id: string; role: "assistant"; tool: "report"; args: { version: number } }
  | {
      id: string;
      role: "assistant";
      tool: "delivered";
      args: { file: string };
    };

const LEVEL = pkg.levels.length - 1; // the most detailed model: parallel workers + user stops
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class ProcessStore {
  engine: Any;
  started = false;
  pace = 150;
  autopilot = false;
  feed: FeedEntry[] = [];
  /** User stops answered in this run. */
  answered = 0;
  version = 0;
  private listeners = new Set<() => void>();
  private frame = 0;
  private seq = 0;
  private seen = {
    stage: "",
    leaf: "",
    spawned: new Set<string>(),
    workers: new Set<string>(),
    report: 0,
    delivered: "",
    status: "",
  };
  private openAsk: Extract<FeedEntry, { tool: "askUser" }> | undefined;

  constructor() {
    this.load();
  }

  // ── engine lifecycle ──
  private load() {
    this.engine?.stopAll();
    this.engine = loadProcess(pkg, {
      level: LEVEL,
      layers: {
        viz: true,
        debugger: false,
        actions: true,
        triggers: true,
        ui: true,
        autopilot: this.autopilot,
      },
      delay: (units: number) => sleep(this.pace * units),
      autopilotDelay: () => sleep(this.pace * 6),
    });
    this.engine.onChange(() => {
      this.observe();
      this.changed();
    });
    this.feed = [];
    this.answered = 0;
    this.seen = {
      stage: "",
      leaf: "",
      spawned: new Set(),
      workers: new Set(),
      report: 0,
      delivered: "",
      status: "",
    };
    this.openAsk = undefined;
  }

  start() {
    this.load();
    this.started = true;
    this.say(
      "Starting the product report. I'll read the example reports first, then build the template.",
    );
    this.engine.start(pkg.newWorld());
    this.changed();
  }

  setAutopilot(on: boolean) {
    this.autopilot = on;
    this.engine.setLayer("autopilot", on);
    this.changed();
  }

  setPace(ms: number) {
    this.pace = ms;
    this.changed();
  }

  // ── reading ──
  get world(): Any {
    return this.engine.world;
  }
  get root(): Any {
    return this.engine.root;
  }
  get config(): Any {
    return pkg.levels[LEVEL].root;
  }
  get processes(): Any {
    return pkg.levels[LEVEL].processes;
  }
  /** The root run's state path, root key first. */
  get path(): string[] {
    return this.root?.status === "running" ? this.root.path : [];
  }
  get status(): "idle" | "running" | "done" | "stopped" {
    return this.root ? this.root.status : "idle";
  }
  label(key: string, root = this.config) {
    return stateLabelOf(root, key);
  }
  stateConfig(path: string[], root = this.config): Any {
    return configAt(root, path);
  }
  /** Mounted UI widgets (live state handlers) — the user stop, when one is active. */
  get mounted(): Any[] {
    return this.engine.layer("ui").mounted;
  }
  get stop(): Any | undefined {
    return this.mounted.find((m: Any) => m.stop && m.run === this.root);
  }
  workersOf(stateKey: string): Any[] {
    return this.root ? this.root.children.filter((c: Any) => c.parentState === stateKey) : [];
  }

  // ── acting ──
  /** Call an intent through a live mount (the state hears it), else directly on the world. */
  intent(name: string, ...args: Any[]) {
    const m = this.stop;
    const result =
      m && name !== "focus"
        ? m.intent(name, ...args)
        : (pkg.handlers.intents as Any)[name](this.world, ...args);
    this.engine.changed();
    return result;
  }

  /** A chat message: steers the active stop, or explains what the process is doing. */
  async send(text: string) {
    this.push({ role: "user", text });
    if (!this.started || this.status !== "running") {
      if (/^(start|go|run)\b/i.test(text.trim())) return this.start();
      return this.say(
        this.status === "done"
          ? "The report is delivered. Say “start” to run it again."
          : "Say “start” (or press Start) to run the process.",
      );
    }
    const m = this.stop;
    if (!m)
      return this.say(
        `I'm working on “${this.label(this.path.at(-1) ?? "")}”. I'll ask you at the next review point; you can steer me then.`,
      );
    const result = m.intent("steer", m.stateKey, text);
    this.say(result?.reply ?? "Noted.");
  }

  // ── the conversation feed ──
  private push(e: Any) {
    const entry = { id: `f${++this.seq}`, ...e } as FeedEntry;
    this.feed = [...this.feed, entry];
    return entry;
  }
  private say(text: string) {
    this.push({ role: "assistant", text });
    this.changed();
  }

  /** Turn engine progress into feed entries (called on every engine change). */
  private observe() {
    const root = this.root;
    if (!root) return;
    const w = this.world;
    const [, stage, ...rest] = root.path as string[];
    const leaf = rest.at(-1) ?? stage;
    if (root.status === "running" && stage && stage !== this.seen.stage) {
      this.seen.stage = stage;
      this.push({ role: "assistant", tool: "stage", args: { stage } });
    }
    // worker waves: one entry per (state, wave)
    for (const c of root.children as Any[]) {
      if (this.seen.workers.has(c.id)) continue;
      this.seen.workers.add(c.id);
      const key = `${c.parentState}:${root.visited.get(c.parentState) ?? 1}`;
      if (this.seen.spawned.has(key)) continue;
      this.seen.spawned.add(key);
      // the engine keeps earlier waves' workers: this wave starts at this worker
      const from = this.workersOf(c.parentState).indexOf(c);
      this.push({
        role: "assistant",
        tool: "workers",
        args: {
          stage: stage ?? "",
          state: c.parentState,
          wave: root.visited.get(c.parentState) ?? 1,
          from,
        },
      });
    }
    if (leaf !== this.seen.leaf) {
      if (this.openAsk) {
        const last = root.lastTaken?.event;
        this.feed = this.feed.map((e) =>
          e === this.openAsk ? { ...e, result: { event: last ?? "left" } } : e,
        );
        this.openAsk = undefined;
        this.answered++;
      }
      this.seen.leaf = leaf ?? "";
      const conf = leaf && this.stateConfig(root.path);
      if (conf?.actor === "user")
        this.openAsk = this.push({
          role: "assistant",
          tool: "askUser",
          args: { state: leaf, visit: root.visited.get(leaf) ?? 1 },
        }) as Extract<FeedEntry, { tool: "askUser" }>;
    }
    if (w?.report && w.report.version !== this.seen.report) {
      this.seen.report = w.report.version;
      this.push({
        role: "assistant",
        tool: "report",
        args: { version: w.report.version },
      });
    }
    if (w?.delivered && w.delivered.file !== this.seen.delivered) {
      this.seen.delivered = w.delivered.file;
      this.push({
        role: "assistant",
        tool: "delivered",
        args: { file: w.delivered.file },
      });
    }
  }

  // ── subscription ──
  changed = () => {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.version++;
      for (const l of this.listeners) l();
    });
  };
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getVersion = () => this.version;
}

export const store = new ProcessStore();

/** Re-render on every process change; returns the store. */
export function useProcess() {
  useSyncExternalStore(store.subscribe, store.getVersion);
  return store;
}

export const STAGES: { key: string; label: string }[] = store.config.states.map((s: Any) => ({
  key: s.key,
  label: s.label,
}));
