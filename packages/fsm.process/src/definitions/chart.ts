import { ENGINE_EVENT_DESCRIPTIONS } from "./engine-events.ts";
import {
  normalizeEventTable,
  normalizeRounds,
  normalizeTableSpawn,
  normalizeTableWrites,
  reaskFormsOf,
  sendBackEventOf,
  tableEvents,
} from "./event-tables.ts";
import type {
  ChartEvent,
  ChartEventInput,
  DataSpecs,
  ProcessState,
  SpawnSpec,
  VariableSpec,
} from "./types.ts";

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

/** The key each kind of a state's declared data is named by. */
const DATA_SPEC_KEYS = { files: "path", variables: "name" } as const;

/**
 * A state's `inputs` or `outputs`, its malformed entries dropped and reported (statewalker-fsm#434):
 * an object of `files` (each `{ path, … }`) and `variables` (each `{ name, … }`).
 */
export function normalizeDataSpecs(
  side: "inputs" | "outputs" | "cells",
  raw: unknown,
): { specs: DataSpecs; problems: string[] } {
  const problems: string[] = [];
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { specs: {}, problems: [`'${side}' must be an object with files and variables`] };
  }
  const specs = { ...(raw as Record<string, unknown>) } as DataSpecs & Record<string, unknown>;
  for (const [kind, key] of Object.entries(DATA_SPEC_KEYS) as Array<
    [keyof typeof DATA_SPEC_KEYS, string]
  >) {
    const list = (raw as Record<string, unknown>)[kind];
    if (list === undefined) continue;
    if (!Array.isArray(list)) {
      problems.push(`'${side}.${kind}' must be an array`);
      delete specs[kind];
      continue;
    }
    const kept: unknown[] = [];
    list.forEach((entry, i) => {
      const ok =
        typeof entry === "object" &&
        entry !== null &&
        !Array.isArray(entry) &&
        typeof (entry as Record<string, unknown>)[key] === "string";
      if (ok) kept.push(entry);
      else {
        problems.push(
          `${side}.${kind}[${i}] must be an object with a string ${key}: ${JSON.stringify(entry)}`,
        );
      }
    });
    (specs as Record<string, unknown>)[kind] = kept;
  }
  return { specs, problems };
}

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
    if (Array.isArray(state.events)) {
      // An events table: its rules declare the events (event-tables.ts).
      const normalized = normalizeEventTable(state.events);
      for (const message of normalized.problems) problems.push({ path: here, message });
      out.table = normalized.table;
      out.events = normalized.events;
    } else if (state.events !== undefined) {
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
    for (const side of ["inputs", "outputs", "cells"] as const) {
      if (state[side] === undefined) continue;
      if (side === "cells" && !Array.isArray(state.states)) {
        problems.push({
          path: here,
          message: "'cells' belong to a composite state or the root: what its substates share",
        });
        delete out.cells;
        continue;
      }
      const { specs, problems: found } = normalizeDataSpecs(side, state[side]);
      for (const message of found) problems.push({ path: here, message });
      out[side] = specs;
    }
    normalizeTableState(out, here, problems);
    if (Array.isArray(state.states)) {
      const states: ProcessState[] = [];
      state.states.forEach((child, i) => {
        if (typeof child === "object" && child !== null && !Array.isArray(child)) {
          states.push(walk(child as Record<string, unknown>, here));
        } else {
          problems.push({
            path: here,
            message: `states[${i}] must be a state object: ${JSON.stringify(child)}`,
          });
        }
      });
      out.states = states;
    } else if (state.states !== undefined) {
      problems.push({ path: here, message: "'states' must be an array of state objects" });
      delete out.states;
    }
    if (state.transitions !== undefined) {
      if (!Array.isArray(state.transitions)) {
        problems.push({ path: here, message: "'transitions' must be an array" });
        delete out.transitions;
      } else {
        const transitions: [string, string, string][] = [];
        state.transitions.forEach((t, i) => {
          if (Array.isArray(t) && t.length === 3 && t.every((p) => typeof p === "string")) {
            transitions.push(t as [string, string, string]);
          } else {
            problems.push({
              path: here,
              message: `transitions[${i}] must be [from, event, to], three strings: ${JSON.stringify(t)}`,
            });
          }
        });
        out.transitions = transitions;
      }
    }
    addReaskTransitions(out);
    return out;
  };
  return { chart: walk(raw as Record<string, unknown>, []), problems };
}

/**
 * A form leaf that asks again (event-tables.ts, `reaskFormsOf`) gets the transition its re-ask
 * takes, from the leaf to itself, unless its parent has one for that event from the leaf already:
 * the author never writes it.
 */
function addReaskTransitions(parent: ProcessState) {
  for (const child of parent.states ?? []) {
    if (!reaskFormsOf(child).length) continue;
    const event = sendBackEventOf(child);
    const transitions = parent.transitions ?? [];
    if (transitions.some(([from, e]) => from === child.key && e === event)) continue;
    parent.transitions = [...transitions, [child.key, event, child.key]];
  }
}

/**
 * The rest of a table state (event-tables.ts): its `rounds` and their events, its timers' events
 * declared, and an output variable `event` typed as an enum of the table's events, so the agent
 * names the event it claims. `constants` belong to the root.
 */
function normalizeTableState(out: ProcessState, here: string[], problems: ChartProblem[]) {
  if (out.constants !== undefined) {
    if (here.length > 1) {
      problems.push({ path: here, message: "'constants' belong to the chart's root" });
      delete out.constants;
    } else if (
      typeof out.constants !== "object" ||
      out.constants === null ||
      Array.isArray(out.constants)
    ) {
      problems.push({ path: here, message: "'constants' must be an object" });
      delete out.constants;
    }
  }
  if (out.rounds !== undefined) {
    const { rounds, problem } = normalizeRounds(out.rounds);
    if (!out.table) {
      problems.push({ path: here, message: "'rounds' needs an events table ('events' as a list)" });
      delete out.rounds;
    } else if (problem || !rounds) {
      problems.push({ path: here, message: problem ?? "'rounds' is malformed" });
      delete out.rounds;
    } else out.rounds = rounds;
  }
  for (const field of ["spawn", "write"] as const) {
    if (out[field] === undefined) continue;
    if (!out.table) {
      problems.push({
        path: here,
        message: `'${field}' needs an events table ('events' as a list)`,
      });
      delete out[field];
      continue;
    }
    const normalized =
      field === "spawn" ? normalizeTableSpawn(out.spawn) : normalizeTableWrites(out.write);
    if (normalized.problem) {
      problems.push({ path: here, message: normalized.problem });
      delete out[field];
    } else (out as Record<string, unknown>)[field] = normalized.value;
  }
  if (!out.table) return;
  out.events ??= {};
  const events = out.events;
  const reasks = reaskFormsOf(out).length > 0;
  if (reasks) {
    events[sendBackEventOf(out)] ??= {
      description: "An answer satisfied no event's condition: the form is asked again",
    };
  }
  if (out.rounds) {
    events[sendBackEventOf(out)] ??= {
      description: "Sent back to the agent: no event's condition held",
    };
    events[out.rounds.onExhausted] ??= {
      description: reasks
        ? `The form was asked ${out.rounds.max} times and no event's condition held`
        : `The agent's ${out.rounds.max} rounds were spent and no event's condition held`,
    };
  }
  for (const timers of [out.after, out.at]) {
    if (typeof timers !== "object" || timers === null || Array.isArray(timers)) continue;
    for (const [when, event] of Object.entries(timers)) {
      if (typeof event === "string" && event) {
        events[event] ??= { description: `The timer ${when} fired` };
      }
    }
  }
  const outputs = out.outputs?.variables as VariableSpec[] | undefined;
  const claim = outputs?.findIndex((v) => v.name === "event") ?? -1;
  if (outputs && claim >= 0) {
    const spec = outputs[claim];
    out.outputs = {
      ...out.outputs,
      variables: outputs.map((v, i) =>
        i === claim
          ? {
              ...spec,
              schema: {
                ...(spec.schema ?? {}),
                type: "string",
                enum: tableEvents(out.table ?? []),
              },
            }
          : v,
      ),
    };
  }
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
