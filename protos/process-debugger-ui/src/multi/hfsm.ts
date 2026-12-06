// PROTOTYPE real process descriptions in the debugger: an HFSM config (a root state config plus
// the sub-process configs its states spawn, as the process packages declare them) becomes a run
// with no steps, so variant F explores the definition: the state tree, each state's chart, and a
// spawning state opened into the sub-process it runs.

import type { Run } from "@/multi/model";
import type { Actor, EventInfo, ProcessNode } from "@/process/model";

/** The shape of a process package's state config (structural: any package's configs fit). */
export interface HfsmConfig {
  key: string;
  label?: string;
  summary?: string;
  goal?: string;
  actor?: string;
  /** the sub-process run once per item; several when one state sends different kinds of worker */
  process?: string | string[];
  events?: Record<string, EventInfo>;
  transitions?: [string, string, string][];
  states?: HfsmConfig[];
}

export interface HfsmLevel {
  id: string;
  name: string;
  note: string;
  root: HfsmConfig;
  processes: Record<string, HfsmConfig>;
}

const ACTORS = new Set<string>(["system", "agent", "tool", "user"]);

/** `ReadDocset` → `Read docset`, as the explorer names a state without a label. */
const words = (key: string) => {
  const s = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

function toNode(c: HfsmConfig, labelOf: (process: string) => string): ProcessNode {
  const node: ProcessNode = {
    key: c.key,
    label: c.label ?? words(c.key),
    actor: c.actor && ACTORS.has(c.actor) ? (c.actor as Actor) : undefined,
    summary: c.summary,
    goal: c.goal,
    events: c.events,
    transitions: c.transitions,
    children: c.states?.map((s) => toNode(s, labelOf)),
  };
  const procs = typeof c.process === "string" ? [c.process] : (c.process ?? []);
  if (procs.length === 1) node.spawns = procs[0];
  // several kinds of worker: one child per kind, each spawning its process, all running at once
  if (procs.length > 1)
    node.children = procs.map((p) => ({
      key: p,
      label: labelOf(p),
      actor: "system",
      summary: `The ${labelOf(p)} workers ${node.label} runs in parallel.`,
      spawns: p,
    }));
  return node;
}

/** One level of a process package as a run that never starts: only the root process exists. */
export function definitionRun(id: string, label: string, level: HfsmLevel): Run {
  const labelOf = (p: string) => level.processes[p]?.label ?? words(p);
  const root = level.root.key;
  const defs: Record<string, ProcessNode> = { [root]: toNode(level.root, labelOf) };
  for (const [key, c] of Object.entries(level.processes))
    defs[key] = toNode({ ...c, key }, labelOf);
  const initial = { paths: { [root]: [] }, data: { [root]: {} } };
  return {
    id,
    label,
    defs,
    root,
    instances: { [root]: { id: root, def: root, spawnedAt: 0, endedAt: 0 } },
    steps: [],
    initial,
    snapshots: [],
    duration: 0,
  };
}
