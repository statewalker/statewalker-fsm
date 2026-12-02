// PROTOTYPE the execution log: one JSON object per line, written while a process executes and
// enough to (a) rebuild the run for the debugger without the engine (instances with their initial
// data, every step with the data it changed) and (b) execute it again (every user decision, as the
// intent with its arguments, and every event the debugger forced, keyed by instance, state and visit).
// A live execution builds its run through the same RunBuilder as a loaded log, so both look alike.

import type { Run } from "@/multi/model";
import type { Change, Data, ProcessNode } from "@/process/model";

export interface RunLine {
  type: "run";
  version: 1;
  package: string;
  level: number;
  levelId: string;
  title: string;
  startedAt: string;
  autopilot: boolean;
  pace: number;
  /** the log this execution re-ran */
  replayOf?: string;
}

export interface InstanceLine {
  type: "instance";
  at: number;
  /** `ProductReport`, `PartExtraction#Performance` */
  id: string;
  def: string;
  item?: string;
  parent?: string;
  spawnedIn?: string;
  /** its data when spawned: the world for the root, the item for a worker */
  data: Data;
}

export interface StepLine {
  type: "step";
  at: number;
  instance: string;
  /** "" = the start of the instance */
  event: string;
  /** the layer that proposed it (actions, triggers, autopilot…), "engine" for a start, "debugger" when forced */
  by: string;
  facts: Data;
  /** the active path below the process root, before and after; [] = not started / finished */
  from: string[];
  to: string[];
  /** the top-level keys of the instance's data the step changed, with their new values */
  changes: { key: string; after: unknown }[];
}

/** What a user (or the autopilot, or the debugger) did in a state: replayed on re-execution. */
export interface ActionLine {
  type: "action";
  at: number;
  instance: string;
  path: string[];
  /** which visit of that state (1 = the first) */
  visit: number;
  intent?: { name: string; args: unknown[] };
  force?: string;
}

export interface NoteLine {
  type: "autopilot" | "end";
  at: number;
  on?: boolean;
  status?: string;
}

export type LogLine = RunLine | InstanceLine | StepLine | ActionLine | NoteLine;

export const toJsonl = (lines: LogLine[]) => `${lines.map((l) => JSON.stringify(l)).join("\n")}\n`;
export const fromJsonl = (text: string): LogLine[] =>
  text
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));

/** Grows a debugger run, line by line. */
export class RunBuilder {
  readonly run: Run;
  private paths: Record<string, string[]> = {};
  private data: Record<string, Data> = {};
  private spawned: string[] = [];

  constructor(id: string, label: string, defs: Record<string, ProcessNode>, root: string) {
    this.run = { id, label, defs, root, instances: {}, steps: [], initial: { paths: {}, data: {} }, snapshots: [], duration: 0 };
  }

  add(line: LogLine) {
    const { run } = this;
    if (line.type === "instance") {
      const at = run.steps.length;
      run.instances[line.id] = { id: line.id, def: line.def, item: line.item, parent: line.parent, spawnedIn: line.spawnedIn, spawnedAt: at, endedAt: at };
      this.paths[line.id] = [];
      this.data[line.id] = line.data;
      if (line.id === run.root) run.initial = { paths: { [line.id]: [] }, data: { [line.id]: line.data } };
      else this.spawned.push(line.id);
    }
    if (line.type !== "step") return;
    const index = run.steps.length;
    const { from, to } = line;
    let common = 0;
    while (common < from.length && common < to.length && from[common] === to[common]) common++;
    if (common === to.length && to.length === from.length && to.length > 0) common--; // a loop re-enters the leaf
    const before = this.data[line.instance] ?? {};
    const after = { ...before };
    const changes: Change[] = line.changes.map((c) => {
      after[c.key] = c.after;
      return { key: c.key, before: before[c.key], after: c.after };
    });
    this.paths[line.instance] = to;
    this.data[line.instance] = after;
    run.instances[line.instance].endedAt = index;
    run.snapshots.push({ paths: { ...this.paths }, data: { ...this.data } });
    const actor = line.by === "autopilot" || line.by === "debugger" ? "user" : line.by === "actions" ? "tool" : "system";
    run.steps.push({
      index,
      at: line.at,
      instance: line.instance,
      event: line.event || "start",
      actor,
      from,
      to,
      exited: from.slice(common).reverse(),
      entered: to.slice(common),
      changes,
      note: line.by === "debugger" ? "forced by the debugger" : undefined,
      spawned: this.spawned,
    });
    this.spawned = [];
    run.duration = line.at;
  }
}

/** The run a saved log describes, for the debugger. */
export function runFromLog(id: string, label: string, defs: Record<string, ProcessNode>, lines: LogLine[]): Run {
  const root = lines.find((l): l is InstanceLine => l.type === "instance" && !l.parent)?.id ?? "";
  const b = new RunBuilder(id, label, defs, root);
  for (const l of lines) b.add(l);
  return b.run;
}

/** Undefined when both logs took the same events in every instance; else the first difference. */
export function compareLogs(a: LogLine[], b: LogLine[]): string | undefined {
  const seq = (lines: LogLine[]) => {
    const m = new Map<string, string[]>();
    for (const l of lines) if (l.type === "step") m.set(l.instance, [...(m.get(l.instance) ?? []), l.event || "start"]);
    return m;
  };
  const [x, y] = [seq(a), seq(b)];
  for (const id of new Set([...x.keys(), ...y.keys()])) {
    const [p, q] = [x.get(id), y.get(id)];
    if (!p) return `${id} ran only in the re-run`;
    if (!q) return `${id} did not run again`;
    const i = p.findIndex((e, j) => e !== q[j]);
    if (i >= 0 || p.length !== q.length) {
      const at = i >= 0 ? i : Math.min(p.length, q.length);
      return `${id}, event ${at + 1}: ${p[at] ?? "(none)"} then, ${q[at] ?? "(none)"} now`;
    }
  }
  return undefined;
}
