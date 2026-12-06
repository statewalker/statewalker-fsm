// PROTOTYPE process model and recorded run: what every debugger variant shows.
// A process is a tree of states; a composite state's `transitions` are [from, event, to]
// ("" = its initial / final pseudo-state). A run is a list of steps; each step is one event that
// moved the active path `from` → `to` and changed the process data.

export type Actor = "system" | "agent" | "tool" | "user";

export interface ProcessNode {
  key: string;
  label: string;
  actor?: Actor;
  summary?: string;
  /** what the state is for (real process descriptions carry it) */
  goal?: string;
  /** why each event fires, by event name */
  events?: Record<string, EventInfo>;
  /** runs once per item (the instance shows as `Key#item` in active paths) */
  perItem?: string;
  /** the child process this state spawns (one instance per item), and waits for */
  spawns?: string;
  children?: ProcessNode[];
  transitions?: [string, string, string][];
}

export interface EventInfo {
  source?: string;
  trigger?: string;
  condition?: string;
  label?: string;
}

export type Data = Record<string, unknown>;

export interface Change {
  key: string;
  before: unknown;
  after: unknown;
}

export interface Step {
  index: number;
  event: string;
  actor: Actor;
  /** active path before the step, root first; [] before the start */
  from: string[];
  /** active path after the step; [] once the process has finished */
  to: string[];
  exited: string[];
  entered: string[];
  /** the whole process data after the step */
  data: Data;
  changes: Change[];
  note?: string;
  /** ms since the start of the run, when the step happened */
  at: number;
}

/** `ExtractSection#Risks` → `ExtractSection` */
export const baseKey = (key: string) => key.split("#")[0];
export const instanceOf = (key: string) => key.split("#")[1];

export function findNode(root: ProcessNode, key: string): ProcessNode | undefined {
  const k = baseKey(key);
  if (root.key === k) return root;
  for (const c of root.children ?? []) {
    const found = findNode(c, k);
    if (found) return found;
  }
  return undefined;
}

export function parentOf(root: ProcessNode, key: string): ProcessNode | undefined {
  const k = baseKey(key);
  for (const c of root.children ?? []) {
    if (c.key === k) return root;
    const found = parentOf(c, k);
    if (found) return found;
  }
  return undefined;
}

/** Every node, depth-first, with its depth (root = 0). */
export function walk(root: ProcessNode, depth = 0): { node: ProcessNode; depth: number }[] {
  return [{ node: root, depth }, ...(root.children ?? []).flatMap((c) => walk(c, depth + 1))];
}

/** The events a state can fire: the transitions leaving it in its parent. */
export function eventsOf(root: ProcessNode, key: string): { event: string; to: string }[] {
  const k = baseKey(key);
  return (parentOf(root, k)?.transitions ?? [])
    .filter(([from]) => from === k)
    .map(([, event, to]) => ({ event, to: to || "(exit)" }));
}

// ── recording ─────────────────────────────────────────────────────────────────────────────────

export interface ScriptLine {
  event: string;
  actor: Actor;
  /** the active path after the event, below the root; [] = finished */
  to: string[];
  /** dotted keys → new values */
  set?: Record<string, unknown>;
  note?: string;
  /** how long the states entered by this event run before the next event */
  ms: number;
}

export function setPath(data: Data, dotted: string, value: unknown) {
  const keys = dotted.split(".");
  let o = data as Record<string, unknown>;
  for (const k of keys.slice(0, -1)) {
    if (typeof o[k] !== "object" || o[k] === null) o[k] = {};
    o = o[k] as Record<string, unknown>;
  }
  o[keys[keys.length - 1]] = value;
}

export function getPath(data: Data, dotted: string): unknown {
  return dotted
    .split(".")
    .reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], data);
}

/** Replays a script into steps: full data snapshots, changes, entered and exited states. */
export function record(root: ProcessNode, initial: Data, script: ScriptLine[]): Step[] {
  let data = structuredClone(initial);
  let path: string[] = [];
  let at = 0;
  return script.map((line, index) => {
    const before = data;
    data = structuredClone(data);
    const changes: Change[] = [];
    for (const [k, v] of Object.entries(line.set ?? {})) {
      changes.push({ key: k, before: getPath(before, k), after: v });
      setPath(data, k, v);
    }
    const to = line.to.length ? [root.key, ...line.to] : [];
    let common = 0;
    while (common < path.length && common < to.length && path[common] === to[common]) common++;
    // a transition from a leaf to itself (a loop) leaves and re-enters it
    if (common === to.length && to.length === path.length && to.length > 0) common--;
    const step: Step = {
      index,
      event: line.event,
      actor: line.actor,
      from: path,
      to,
      exited: path.slice(common).reverse(),
      entered: to.slice(common),
      data,
      changes,
      note: line.note,
      at,
    };
    at += line.ms;
    path = to;
    return step;
  });
}
