// PROTOTYPE multi-process run: a root process whose states spawn child process instances (one per
// item) that run in parallel and are awaited by the spawning state. Each instance is scripted on
// its own clock; `recordRun` merges the scripts by time into one list of steps, and keeps, per
// step, the active path and data of every instance spawned so far.

import { type Actor, type Change, type Data, getPath, type ProcessNode, setPath } from "@/process/model";

export interface Instance {
  /** `ProductReport`, `ExtractSection#Risks`, `ResolveGap#Risks` */
  id: string;
  def: string;
  item?: string;
  parent?: string;
  /** the parent's state that spawned it */
  spawnedIn?: string;
  /** the step that spawned it (the root: its first step) */
  spawnedAt: number;
  /** its last step (it finished there) */
  endedAt: number;
}

export interface MStep {
  index: number;
  at: number;
  instance: string;
  event: string;
  actor: Actor;
  /** the instance's active path below its process root; [] = not started / finished */
  from: string[];
  to: string[];
  exited: string[];
  entered: string[];
  changes: Change[];
  note?: string;
  /** instances this step spawned */
  spawned: string[];
}

export interface Snapshot {
  paths: Record<string, string[]>;
  data: Record<string, Data>;
}

export interface Run {
  id: string;
  label: string;
  defs: Record<string, ProcessNode>;
  root: string;
  instances: Record<string, Instance>;
  steps: MStep[];
  /** the state before the start (only the root exists, not started) */
  initial: Snapshot;
  /** the state after each step */
  snapshots: Snapshot[];
  /** ms from the first to the last step */
  duration: number;
}

export interface Line {
  event: string;
  actor: Actor;
  /** the instance's active path after the event; [] = finished */
  to: string[];
  set?: Record<string, unknown>;
  note?: string;
  /** time until this instance's next event (after a spawn: after the children are done) */
  ms: number;
  /** children started when this event enters its state; the next line waits for all of them */
  spawn?: ChildScript[];
}

export interface ChildScript {
  def: string;
  item: string;
  data?: Data;
  lines: Line[];
}

interface Raw {
  at: number;
  seq: number;
  instance: string;
  line: Line;
  spawned: string[];
}

export function recordRun(id: string, label: string, defs: Record<string, ProcessNode>, root: string, rootData: Data, rootLines: Line[]): Run {
  const raws: Raw[] = [];
  const meta: Record<string, Omit<Instance, "spawnedAt" | "endedAt"> & { data: Data }> = { [root]: { id: root, def: root, data: rootData } };
  let seq = 0;

  const play = (instance: string, lines: Line[], t0: number): number => {
    let t = t0;
    for (const line of lines) {
      const raw: Raw = { at: t, seq: seq++, instance, line, spawned: [] };
      raws.push(raw);
      if (!line.spawn) {
        t += line.ms;
        continue;
      }
      let end = t;
      line.spawn.forEach((c, i) => {
        const cid = `${c.def}#${c.item}`;
        if (meta[cid]) throw new Error(`duplicate instance ${cid}`);
        meta[cid] = { id: cid, def: c.def, item: c.item, parent: instance, spawnedIn: line.to.at(-1), data: c.data ?? {} };
        raw.spawned.push(cid);
        end = Math.max(end, play(cid, c.lines, t + 60 * (i + 1)));
      });
      t = end + line.ms;
    }
    return t - (lines.at(-1)?.ms ?? 0);
  };
  play(root, rootLines, 0);
  raws.sort((a, b) => a.at - b.at || a.seq - b.seq);

  const instances: Record<string, Instance> = {};
  const paths: Record<string, string[]> = { [root]: [] };
  const data: Record<string, Data> = { [root]: structuredClone(rootData) };
  const initial: Snapshot = { paths: { ...paths }, data: { ...data } };
  const snapshots: Snapshot[] = [];
  const steps: MStep[] = raws.map((r, index) => {
    const { line } = r;
    instances[r.instance] ??= { ...meta[r.instance], spawnedAt: index, endedAt: index };
    instances[r.instance].endedAt = index;
    const from = paths[r.instance] ?? [];
    const to = line.to;
    let common = 0;
    while (common < from.length && common < to.length && from[common] === to[common]) common++;
    if (common === to.length && to.length === from.length && to.length > 0) common--; // a loop re-enters the leaf
    const before = data[r.instance];
    const after = structuredClone(before);
    const changes: Change[] = [];
    for (const [k, v] of Object.entries(line.set ?? {})) {
      changes.push({ key: k, before: getPath(before, k), after: v });
      setPath(after, k, v);
    }
    paths[r.instance] = to;
    data[r.instance] = after;
    for (const cid of r.spawned) {
      instances[cid] = { id: cid, def: meta[cid].def, item: meta[cid].item, parent: meta[cid].parent, spawnedIn: meta[cid].spawnedIn, spawnedAt: index, endedAt: index };
      paths[cid] = [];
      data[cid] = structuredClone(meta[cid].data);
    }
    snapshots.push({ paths: { ...paths }, data: { ...data } });
    return {
      index,
      at: r.at,
      instance: r.instance,
      event: line.event,
      actor: line.actor,
      from,
      to,
      exited: from.slice(common).reverse(),
      entered: to.slice(common),
      changes,
      note: line.note,
      spawned: r.spawned,
    };
  });
  return { id, label, defs, root, instances, steps, initial, snapshots, duration: steps.at(-1)?.at ?? 0 };
}

/** The instance and its ancestors, the instance first. */
export function chainOf(run: Run, id: string): Instance[] {
  const out: Instance[] = [];
  for (let i: Instance | undefined = run.instances[id]; i; i = i.parent ? run.instances[i.parent] : undefined) out.push(i);
  return out;
}

/** Instances in tree order (parent, then its children by spawn order), with their depth. */
export function instanceTree(run: Run, visible: (i: Instance) => boolean): { inst: Instance; depth: number }[] {
  const byParent = new Map<string | undefined, Instance[]>();
  for (const i of Object.values(run.instances)) {
    if (!visible(i)) continue;
    const list = byParent.get(i.parent) ?? [];
    list.push(i);
    byParent.set(i.parent, list);
  }
  const out: { inst: Instance; depth: number }[] = [];
  const visit = (parent: string | undefined, depth: number) => {
    for (const i of (byParent.get(parent) ?? []).sort((a, b) => a.spawnedAt - b.spawnedAt || a.id.localeCompare(b.id))) {
      out.push({ inst: i, depth });
      visit(i.id, depth + 1);
    }
  };
  visit(undefined, 0);
  return out;
}
