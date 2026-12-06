// PROTOTYPE the rows of variant F's flame tracks: a tree of processes and their states. A closed row
// is one track holding every state below it, nested states stacked like call frames; an open row
// holds only its own block and lists its sub-states as rows beneath it. Sub-processes are always
// rows under their parent process; when the state that spawned one is open, the sub-process is a
// row under that state instead. Pure layout: which rows, in which order, and which state block on
// which line of which row.

import type { Instance, Run } from "./model";

/** A state's stay in one instance: entered at step `from`, left at step `to`. */
export interface Span {
  inst: string;
  key: string;
  /** the active path down to this state (its last key is `key`) */
  path: string[];
  depth: number;
  from: number;
  /** the step that left it; undefined = still active at the end of the run */
  to?: number;
}

export function spansOf(run: Run): Span[] {
  const out: Span[] = [];
  const open = new Map<string, Span>(); // `${inst}|${depth}`
  for (const s of run.steps) {
    for (let d = s.to.length; d < 8; d++) {
      const sp = open.get(`${s.instance}|${d}`);
      if (sp) {
        sp.to = s.index;
        open.delete(`${s.instance}|${d}`);
      }
    }
    s.to.forEach((key, depth) => {
      const id = `${s.instance}|${depth}`;
      const sp = open.get(id);
      if (sp && sp.key === key && !s.entered.includes(key)) return;
      if (sp) sp.to = s.index;
      const next: Span = {
        inst: s.instance,
        key,
        path: s.to.slice(0, depth + 1),
        depth,
        from: s.index,
      };
      open.set(id, next);
      out.push(next);
    });
  }
  return out;
}

export interface TrackRow {
  /** a process row's id is its instance id; a state row's is `instance|a/b/c` */
  id: string;
  kind: "process" | "state";
  inst: Instance;
  /** [] for a process row */
  path: string[];
  /** indentation in the tree */
  depth: number;
  open: boolean;
  /** it has sub-states or sub-processes to open into */
  expandable: boolean;
  /** lines of blocks it draws (an open process draws its lifetime on one) */
  lines: number;
  /** the blocks drawn in this row, each on its line */
  blocks: { span: Span; line: number }[];
}

export const rowId = (inst: string, path: string[]) =>
  path.length ? `${inst}|${path.join("/")}` : inst;

const startsWith = (path: string[], prefix: string[]) => prefix.every((k, i) => path[i] === k);

/** The state path in its parent that spawned `child` (undefined when it cannot be told). */
export function spawnPath(run: Run, child: Instance): string[] | undefined {
  if (!child.parent || !child.spawnedIn) return undefined;
  const path = run.snapshots[child.spawnedAt]?.paths[child.parent] ?? [];
  const at = path.indexOf(child.spawnedIn);
  return at < 0 ? undefined : path.slice(0, at + 1);
}

/**
 * The rows, top to bottom. `shown(span)` / `alive(instance)` say what exists at the playhead (or,
 * ghosting the future, in the whole recording); `open` holds the ids of the open rows.
 */
export function trackRows(
  run: Run,
  spans: Span[],
  open: Set<string>,
  shown: (s: Span) => boolean,
  alive: (i: Instance) => boolean,
): TrackRow[] {
  const rows: TrackRow[] = [];
  const byInst = new Map<string, Span[]>();
  for (const sp of spans) byInst.set(sp.inst, [...(byInst.get(sp.inst) ?? []), sp]);
  const kidsOf = (id: string) =>
    Object.values(run.instances).filter((i) => i.parent === id && alive(i));

  /** the sub-states of `prefix` that were entered, in the order first entered */
  const subStates = (inst: string, prefix: string[]) => {
    const keys: string[] = [];
    for (const sp of byInst.get(inst) ?? [])
      if (
        sp.depth === prefix.length &&
        startsWith(sp.path, prefix) &&
        shown(sp) &&
        !keys.includes(sp.key)
      )
        keys.push(sp.key);
    return keys;
  };
  /** every block at or below `prefix`, on the line of its depth below it */
  const stacked = (inst: string, prefix: string[]) =>
    (byInst.get(inst) ?? [])
      .filter((sp) => sp.depth >= prefix.length - 1 && startsWith(sp.path, prefix))
      .map((span) => ({ span, line: span.depth - Math.max(prefix.length - 1, 0) }));
  const linesOf = (blocks: { line: number }[]) => Math.max(1, ...blocks.map((b) => b.line + 1));

  const addProcess = (inst: Instance, depth: number) => {
    const isOpen = open.has(inst.id);
    const kids = kidsOf(inst.id);
    const blocks = isOpen ? [] : stacked(inst.id, []);
    rows.push({
      id: inst.id,
      kind: "process",
      inst,
      path: [],
      depth,
      open: isOpen,
      expandable: subStates(inst.id, []).length > 0,
      lines: linesOf(blocks),
      blocks,
    });
    const placed = new Set<string>();
    if (isOpen) addStates(inst, [], depth + 1, kids, placed);
    for (const k of kids) if (!placed.has(k.id)) addProcess(k, depth + 1);
  };

  const addStates = (
    inst: Instance,
    prefix: string[],
    depth: number,
    kids: Instance[],
    placed: Set<string>,
  ) => {
    for (const key of subStates(inst.id, prefix)) {
      const path = [...prefix, key];
      const id = rowId(inst.id, path);
      const isOpen = open.has(id);
      const spawned = kids.filter((k) => spawnPath(run, k)?.join("/") === path.join("/"));
      const blocks = isOpen
        ? stacked(inst.id, path).filter((b) => b.span.depth === path.length - 1)
        : stacked(inst.id, path);
      rows.push({
        id,
        kind: "state",
        inst,
        path,
        depth,
        open: isOpen,
        expandable: subStates(inst.id, path).length > 0 || spawned.length > 0,
        lines: linesOf(blocks),
        blocks,
      });
      if (!isOpen) continue;
      addStates(inst, path, depth + 1, kids, placed);
      for (const k of spawned) {
        placed.add(k.id);
        addProcess(k, depth + 1);
      }
    }
  };

  const root = run.instances[run.root];
  if (root) addProcess(root, 0);
  return rows;
}
