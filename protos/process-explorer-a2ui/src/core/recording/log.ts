// PROTOTYPE the execution log: one JSON object per line, written while a process runs, enough to
// (a) rebuild the run without the engine (instances with their initial data, every step with the
// data it changed) and (b) execute it again (every user decision, as the intent with its
// arguments, every event the debugger forced and every layer switch, keyed by instance, state
// and visit). No UI here: a debugger builds its own view of a run from these lines.

export type Data = Record<string, unknown>;

export interface RunLine {
  type: "run";
  version: 1;
  package: string;
  level: number;
  levelId: string;
  title: string;
  startedAt: string;
  /** every layer of the engine, on or off, when the run started */
  layers: Record<string, boolean>;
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

/** A layer switched on or off during the run. */
export interface LayerLine {
  type: "layer";
  at: number;
  id: string;
  on: boolean;
}

export interface EndLine {
  type: "end";
  at: number;
  status: string;
}

export type LogLine = RunLine | InstanceLine | StepLine | ActionLine | LayerLine | EndLine;

export const toJsonl = (lines: LogLine[]) => `${lines.map((l) => JSON.stringify(l)).join("\n")}\n`;
export const fromJsonl = (text: string): LogLine[] =>
  text
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));

/** Undefined when both logs took the same events in every instance; else the first difference. */
export function compareLogs(a: LogLine[], b: LogLine[]): string | undefined {
  const seq = (lines: LogLine[]) => {
    const m = new Map<string, string[]>();
    for (const l of lines)
      if (l.type === "step") m.set(l.instance, [...(m.get(l.instance) ?? []), l.event || "start"]);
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
