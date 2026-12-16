import { ENGINE_EVENT_DESCRIPTIONS } from "./engine-events.ts";
import type { ChartEvent, ChartEventInput, ProcessState, SpawnSpec } from "./types.ts";

const EVENT_FIELDS = new Set(["description", "label", "source", "condition"]);

/** An authored event as an object: a bare sentence is shorthand for `{ description }`. */
export function normalizeEvent(event: ChartEventInput): ChartEvent {
  if (typeof event === "string") return { description: event };
  const out: ChartEvent = { description: event.description };
  if (event.label !== undefined) out.label = event.label;
  if (event.source !== undefined) out.source = event.source;
  if (event.condition !== undefined) out.condition = event.condition;
  return out;
}

/** Why an authored event is malformed, or undefined when it is well formed. */
export function eventProblem(event: unknown): string | undefined {
  if (typeof event === "string") return event.trim() ? undefined : "is an empty sentence";
  if (typeof event !== "object" || event === null || Array.isArray(event)) {
    return "must be a sentence or an object with a description";
  }
  const e = event as Record<string, unknown>;
  if (typeof e.description !== "string" || !e.description.trim()) {
    return "has no description";
  }
  for (const [key, value] of Object.entries(e)) {
    if (!EVENT_FIELDS.has(key)) return `has an unknown field "${key}"`;
    if (typeof value !== "string") return `has a "${key}" that is not a string`;
  }
  return undefined;
}

/** An authored spawn entry as an object: a bare name is shorthand for `{ process }`. */
export function normalizeSpawn(spawn: unknown): SpawnSpec | undefined {
  if (typeof spawn === "string" && spawn) return { process: spawn };
  if (typeof spawn !== "object" || spawn === null || Array.isArray(spawn)) return undefined;
  const s = spawn as Record<string, unknown>;
  if (typeof s.process !== "string" || !s.process) return undefined;
  for (const key of Object.keys(s)) if (key !== "process" && key !== "parameters") return undefined;
  if (s.parameters === undefined) return { process: s.process };
  if (typeof s.parameters !== "object" || s.parameters === null || Array.isArray(s.parameters)) {
    return undefined;
  }
  return { process: s.process, parameters: s.parameters as Record<string, unknown> };
}

export type ChartProblem = { path: string[]; message: string };

/**
 * The chart with every event and spawn entry normalized, and the problems found on the way.
 * Malformed entries are dropped from the result and reported.
 */
export function normalizeChart(raw: unknown): { chart?: ProcessState; problems: ChartProblem[] } {
  const problems: ChartProblem[] = [];
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { problems: [{ path: [], message: "the chart must be an object" }] };
  }
  const walk = (state: Record<string, unknown>, path: string[]): ProcessState => {
    const key = typeof state.key === "string" ? state.key : "";
    const here = [...path, key];
    const out = { ...state } as ProcessState;
    if (state.events !== undefined) {
      const events: Record<string, ChartEvent> = {};
      if (
        typeof state.events !== "object" ||
        state.events === null ||
        Array.isArray(state.events)
      ) {
        problems.push({ path: here, message: "'events' must be an object" });
      } else {
        for (const [name, event] of Object.entries(state.events)) {
          const problem = eventProblem(event);
          if (problem) problems.push({ path: here, message: `event "${name}" ${problem}` });
          else events[name] = normalizeEvent(event as ChartEventInput);
        }
      }
      out.events = events;
    }
    if (state.spawns !== undefined) {
      const spawns: SpawnSpec[] = [];
      if (!Array.isArray(state.spawns)) {
        problems.push({ path: here, message: "'spawns' must be an array" });
      } else {
        state.spawns.forEach((entry, i) => {
          const spawn = normalizeSpawn(entry);
          if (spawn) spawns.push(spawn);
          else {
            problems.push({
              path: here,
              message: `spawn ${i} must be a process name or { process, parameters? }`,
            });
          }
        });
      }
      out.spawns = spawns;
    }
    if (Array.isArray(state.states)) {
      out.states = state.states.map((child) =>
        typeof child === "object" && child !== null
          ? walk(child as Record<string, unknown>, here)
          : (child as ProcessState),
      );
    }
    return out;
  };
  return { chart: walk(raw as Record<string, unknown>, []), problems };
}

/**
 * A state's `agent` block as it applies: every `agent` along its chain (the root first), nearer
 * ones winning key by key. The one rule the engine's agent calls and the build's checks share.
 */
export function agentBlockOf(chain: readonly ProcessState[]): Record<string, unknown> {
  const options: Record<string, unknown> = {};
  for (const config of chain) {
    const agent = config.agent;
    if (agent && typeof agent === "object") Object.assign(options, agent);
  }
  return options;
}

/**
 * Claude Code's tool that writes files: an agent state with file outputs lists it (A1). Without
 * it a CLI agent cannot write them, or writes them only through the shell (`Bash`) or an edit
 * (`Edit`, `MultiEdit`), which a real agent may not do (statewalker-fsm#333). Other adapters
 * (Codex, scripted stand-ins) write without it.
 */
export const FILE_WRITING_TOOL = "Write";

/**
 * Claude Code's tool that reads a file: its Write refuses to overwrite a file the agent has not
 * read in the session (A4).
 */
export const FILE_READING_TOOL = "Read";

/** Claude Code's other tools that can change files, named in A1's warning. */
export const INDIRECT_WRITING_TOOLS = ["Bash", "Edit", "MultiEdit"] as const;

export type StateNode = {
  config: ProcessState;
  path: string[];
  ancestors: ProcessState[];
  isLeaf: boolean;
};

/** Every state of a chart except its root, depth first, with its path and ancestors. */
export function indexStates(chart: ProcessState): StateNode[] {
  const out: StateNode[] = [];
  const walk = (state: ProcessState, path: string[], ancestors: ProcessState[]) => {
    for (const child of state.states ?? []) {
      if (typeof child !== "object" || child === null) continue;
      const childPath = [...path, child.key];
      const childAncestors = [state, ...ancestors];
      out.push({
        config: child,
        path: childPath,
        ancestors: childAncestors,
        isLeaf: !child.states?.length,
      });
      walk(child, childPath, childAncestors);
    }
  };
  walk(chart, [chart.key], []);
  return out;
}

/**
 * The chart as `@statewalker/fsm-validator` reads it: events as their descriptions, and the
 * engine's own events ({@link ENGINE_EVENT_DESCRIPTIONS}) declared on the root, so every state may
 * route them.
 */
export function toValidatorConfig(chart: ProcessState): Record<string, unknown> & { key: string } {
  const out = toValidatorState(chart);
  out.events = {
    ...ENGINE_EVENT_DESCRIPTIONS,
    ...(out.events as Record<string, string> | undefined),
  };
  return out;
}

function toValidatorState(state: ProcessState): Record<string, unknown> & { key: string } {
  const out: Record<string, unknown> & { key: string } = { ...state };
  if (state.events) {
    out.events = Object.fromEntries(
      Object.entries(state.events).map(([name, e]) => [name, e.description]),
    );
  }
  if (Array.isArray(state.states)) {
    out.states = state.states.map((s) =>
      typeof s === "object" && s !== null ? toValidatorState(s) : s,
    );
  }
  return out;
}
