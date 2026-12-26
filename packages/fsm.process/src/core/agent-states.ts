// The engine's side of agent states. A state with a prompt (`prompts/<State>.md`) is an agent state:
// after its handlers, the engine's agent-states hook does its work (the agents module gives one, over
// the agent adapters a host registers). Without a hook, an agent state fails at its start. A
// visit's call runs as its agent job (agent-jobs.ts): a resumed visit gets the job's outcome back
// and is not called again.

import type { AgentEffort, AgentTier } from "../definitions/index.ts";
import type { Transcript, TranscriptSlice } from "./agent-transcript.ts";
import type { Answer, InputRequest, StateContext } from "./context.ts";
import type { LoadedProcess, RunFiles } from "./ports.ts";

/**
 * Which agent adapter (by the name the host registered it under) runs a run's agent states:
 * `states` (`<Process>/<State>` before `<State>`), then `processes` (by name), then the state's own
 * `agent.adapter`, then `default`, then the hook's default.
 */
export type AgentBinding = {
  default?: string;
  processes?: Record<string, string>;
  states?: Record<string, string>;
};

/** Usage of an agent call, summed per key (`inputTokens`, `outputTokens`, `costUsd`, …). */
export type AgentUsage = Record<string, number>;

/** An agent call's events as history keeps them: text merged, tool calls by name and input. */
export type AgentEventSummary =
  | { type: "text"; text: string }
  | { type: "tool"; name: string; input?: unknown; error?: string };

/** One agent call, as history records it. */
export type AgentCallRecord = {
  /** Numbered from 1 within its visit. */
  call: number;
  /** The adapter's registered name, and the model it ran (after alias and tier resolution). */
  adapter: string;
  model?: string;
  /** The kind of model the chart asked for (`agent.tier`), when the model came from it. */
  tier?: AgentTier;
  /** The effort the chart asked for (`agent.effort`). */
  effort?: AgentEffort;
  /** How the model and effort were resolved, when not as asked (an edge fallback, effort ignored). */
  notes?: string[];
  prompt: string;
  events: AgentEventSummary[];
  /** The declared outputs kept from its result. */
  outputs?: Record<string, unknown>;
  summary?: string;
  usage?: AgentUsage;
  /** Why the call failed (an adapter error, a missing output): a failed step check. */
  error?: string;
};

/** Which call of which visit: what a recording of agent calls is looked up by. */
export type AgentCallKey = {
  run: string;
  instance: string;
  state: string;
  visit: number;
  call: number;
};

/**
 * A call as a run recorded it, to replay it (an alternative's recorded agents): its result (or
 * failure) and the instance's files it wrote (their text) or removed (`null`).
 */
export type RecordedCall = {
  outputs?: Record<string, unknown>;
  summary?: string;
  usage?: AgentUsage;
  error?: string;
  files: Array<{ path: string; content: string | null }>;
};

/** Finds the recorded call of the same instance, state, visit and call number; undefined: none. */
export type RecordedCalls = (key: AgentCallKey) => Promise<RecordedCall | undefined>;

/** One visit of an agent state, as the hook gets it. */
/**
 * Where a spawned child instance comes from, for its agent calls' context: the parent's process
 * (its name, and its root's description and outcome) and the parent's state that spawned the
 * child (its path, description and outcome). Worked out from the child's parent reference and the
 * parent's pinned chart, so it is the same after a resume.
 */
export type SpawnOrigin = {
  process: string;
  processDescription?: string;
  processOutcome?: string;
  /** The spawning state's path in the parent's chart, from its root. */
  path: string[];
  description?: string;
  outcome?: string;
  /**
   * The inputs the spawning state and its ancestors declare in the parent, as the parent's agent at
   * that state sees them: a snapshot of their values taken at spawn time (read-only context).
   */
  inputs?: SpawnInputs;
};

/**
 * The spawning state's declared inputs (its own and its ancestors', outermost first) as a child
 * keeps them: each variable's value at spawn time as JSON text (cut past
 * {@link SPAWN_INPUT_MAX_CHARS}: `cut` is the full length), and each file by path only (the child
 * runs in its own data folder). Names the child receives as parameters are left out.
 */
export type SpawnInputs = {
  variables?: Array<{ name: string; json: string; cut?: number; description?: string }>;
  files?: Array<{ path: string; description?: string }>;
};

/** The longest JSON text of a spawning state's input value a child keeps. */
export const SPAWN_INPUT_MAX_CHARS = 2000;

export type AgentVisit = {
  run: string;
  /** The instance path: `root` for the root instance. */
  instance: string;
  process: LoadedProcess;
  /** The visit's context: its state, files, variables, show, log. */
  ctx: StateContext;
  /** Aborted when the visit's state exits (or its timeout fires): the call stops. */
  signal: AbortSignal;
  /** The run's binding of adapters. */
  binding?: AgentBinding;
  /** The run store's files: the hook scopes the agent's view of them. */
  store: RunFiles;
  /** The instance's own data folder in the run store. */
  folder: string;
  /**
   * Reports a file of the instance's data the agent changed (its text, or `null`: removed), already
   * in the store: it is recorded as a write and committed with the step.
   */
  wrote(path: string, content: string | null): Promise<void>;
  /** Opens an input request on the visit (resolves with its answer); asked again, the same one. */
  ask(request: InputRequest): Promise<Answer>;
  /**
   * Opens an input request on the visit (or finds the one opened before) without waiting: its
   * answer once it closed, undefined while it is open (the call then ends its turn).
   */
  request?(request: InputRequest): Promise<Answer | undefined>;
  /** A later turn of the call: its earlier turns, every ask answered (agent-transcript.ts). */
  transcript?: Transcript;
  /** A child instance's origin: the parent's process and spawning state (its prompt's context). */
  spawnedBy?: SpawnOrigin;
  /** Records a call: its history entry, and the visit's mark in the snapshot. */
  record(call: AgentCallRecord): Promise<void>;
};

/** What the hook's work on a visit gives (see {@link AgentStates.run}). */
export type AgentRun = { failure?: string; replayed?: boolean; suspended?: TranscriptSlice };

/** The engine's agent-states hook. */
export type AgentStates = {
  /**
   * Does an agent state's work; a `failure` is a failed step check `agent`. `replayed`: the visit's
   * recorded call stood in for a new one (its outputs had changed before the run stopped, so the
   * trigger's check that they changed during the visit is skipped). `suspended`: an ask whose form
   * is open ended the call's turn (adapters that resume): the turn's slice of its transcript.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: a hook may return nothing
  run(visit: AgentVisit): Promise<AgentRun | undefined | void>;
  /**
   * Checked when a run starts or resumes, over its pinned processes and binding: why its agent
   * states cannot run here (an adapter not registered, or one this runtime cannot run), which
   * refuses the run with an EngineConfigError; undefined when they can.
   */
  check?(processes: LoadedProcess[], binding?: AgentBinding): string | undefined;
};

/** Whether `state` is an agent state of `process`: it has a prompt. */
export function isAgentState(process: LoadedProcess, state: string): boolean {
  return !state.startsWith("_") && typeof process.bundle.prompts[state] === "string";
}

/**
 * Updates, after a committed step, the reason each state's next visit is given: the latest reason
 * (a step's `facts.reason`, or a failed check's `facts.message`) since its previous visit ended,
 * or, for a state's first visit, the reason of the step that entered it (#342). A step with a
 * reason gives it to every state visited before that it leaves, enters again or finds inactive,
 * and to every state it enters for the first time; a step without one clears the reasons of the
 * states it leaves. `counts` is the number of visits of each state after the step.
 */
export function exitReasons(
  reasons: Record<string, string>,
  step: {
    from: string[];
    to: string[];
    visits: Record<string, number>;
    facts?: Record<string, unknown>;
  },
  counts: Record<string, number>,
): void {
  const facts = step.facts ?? {};
  const reason =
    typeof facts.reason === "string"
      ? facts.reason
      : typeof facts.message === "string"
        ? facts.message
        : undefined;
  const from = new Set(step.from);
  const to = new Set(step.to);
  /** Still active through the step: neither left nor entered again. */
  const stays = (key: string) => from.has(key) && to.has(key) && !(key in step.visits);
  if (!reason) {
    for (const key of step.from) if (!stays(key)) delete reasons[key];
    return;
  }
  for (const [key, count] of Object.entries(counts)) {
    const before = count - (key in step.visits ? 1 : 0);
    const enteredFirst = before === 0 && key in step.visits;
    if ((before >= 1 || enteredFirst) && !stays(key)) reasons[key] = reason;
  }
}

/**
 * The reason a visit is given, as its context shows it: on a first visit, why the process came
 * here (`enteredReason`); on a later one, how the previous visit ended (`previousReason`).
 */
export function visitReason(
  reason: string | undefined,
  visit: number,
): { enteredReason?: string; previousReason?: string } {
  if (!reason) return {};
  return visit === 1 ? { enteredReason: reason } : { previousReason: reason };
}
