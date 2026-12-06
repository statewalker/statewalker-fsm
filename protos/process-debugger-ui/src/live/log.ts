// PROTOTYPE the execution log, read into a debugger run. The log itself (its lines, JSONL,
// comparison) is process-explorer-a2ui's (src/core/recording/log.ts); here a RunBuilder grows the
// debugger's run from it, line by line, so a live execution and a loaded log look alike.

import type { Run } from "@/multi/model";
import type { Change, Data, ProcessNode } from "@/process/model";
import type {
  InstanceLine,
  LogLine,
} from "../../../process-explorer-a2ui/src/core/recording/log.ts";

export {
  type ActionLine,
  compareLogs,
  fromJsonl,
  type InstanceLine,
  type LogLine,
  type RunLine,
  type StepLine,
  toJsonl,
} from "../../../process-explorer-a2ui/src/core/recording/log.ts";

/** Grows a debugger run, line by line. */
export class RunBuilder {
  readonly run: Run;
  private paths: Record<string, string[]> = {};
  private data: Record<string, Data> = {};
  private spawned: string[] = [];

  constructor(id: string, label: string, defs: Record<string, ProcessNode>, root: string) {
    this.run = {
      id,
      label,
      defs,
      root,
      instances: {},
      steps: [],
      initial: { paths: {}, data: {} },
      snapshots: [],
      duration: 0,
    };
  }

  add(line: LogLine) {
    const { run } = this;
    if (line.type === "instance") {
      const at = run.steps.length;
      run.instances[line.id] = {
        id: line.id,
        def: line.def,
        item: line.item,
        parent: line.parent,
        spawnedIn: line.spawnedIn,
        spawnedAt: at,
        endedAt: at,
      };
      this.paths[line.id] = [];
      this.data[line.id] = line.data;
      if (line.id === run.root)
        run.initial = { paths: { [line.id]: [] }, data: { [line.id]: line.data } };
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
    const actor =
      line.by === "autopilot" || line.by === "debugger"
        ? "user"
        : line.by === "actions"
          ? "tool"
          : "system";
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
export function runFromLog(
  id: string,
  label: string,
  defs: Record<string, ProcessNode>,
  lines: LogLine[],
): Run {
  const root = lines.find((l): l is InstanceLine => l.type === "instance" && !l.parent)?.id ?? "";
  const b = new RunBuilder(id, label, defs, root);
  for (const l of lines) b.add(l);
  return b.run;
}
