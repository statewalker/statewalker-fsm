// The agent-adapter port: what an agent state's agent call gives an adapter, and what the adapter
// streams back. Adapters: scripted stand-ins (./scripted.ts), the CLI adapter (node entry), later
// harness sessions and Flue agents.
import type {
  AgentEffort,
  AgentTier,
  AgentUsage,
  JsonSchema,
  RunFiles,
  TierModels,
  TranscriptEntry,
} from "../core/index.ts";

/** A tool of a call's tool set: an engine tool (`ask`, `read_data`) or one of the host's. */
export type AgentTool = {
  name: string;
  description: string;
  /** The tool's input, an object schema. */
  inputSchema: JsonSchema;
  run(input: Record<string, unknown>, options: { signal: AbortSignal }): Promise<unknown>;
};

/**
 * The agent options of a state (`agent` in the chart, nearer states winning): `model`, `tier`,
 * `effort`, …. In a call, `model` is the concrete model (aliases and tiers resolved; absent: the
 * adapter's default), `tier` the kind asked for when the model came from it, `effort` the effort.
 */
export type AgentOptions = {
  model?: string;
  tier?: AgentTier;
  effort?: AgentEffort;
  [option: string]: unknown;
};

/** Where a call comes from: for the adapter's logs and for scripted stand-ins. */
export type AgentCallSource = {
  run: string;
  instance: string;
  /** The process's name and definition hash. */
  process: string;
  hash: string;
  state: string;
  visit: number;
  /** The call's number within its visit, from 1. */
  call: number;
};

/** One agent call. */
export type AgentCall = {
  /** The prompt the engine built (see ./prompt.ts). */
  prompt: string;
  /** The process's `prompts/_system.md`, when it has one. */
  system?: string;
  /** The declared output variables as an object schema: the result's `outputs`. */
  outputs: JsonSchema;
  /** A FilesApi view of the run, scoped by the host (default: the instance's data folder). */
  files: RunFiles;
  /** The engine's and the host's tools the call's tool set lists. */
  tools: AgentTool[];
  /** The tool set's other names: the agent's own tools, for the adapter to allow. */
  ownTools: string[];
  /**
   * The state's declared input variables, by name, with their values (`undefined` when unset):
   * what the prompt shows. A scripted stand-in reading another name gets a warning (#312).
   */
  inputs: Record<string, unknown>;
  /**
   * How the state's previous visit ended (`ctx.previousReason`): set exactly when the prompt shows
   * it, so a stand-in or adapter reads it without depending on the prompt's wording (#417).
   */
  previousReason?: string;
  /** On a first visit, why the process came here (`ctx.enteredReason`), as the prompt shows it. */
  enteredReason?: string;
  /** The agent options, the model alias resolved. */
  agent: AgentOptions;
  source: AgentCallSource;
  /**
   * The call's earlier turns, when an ask ended the turn before this one (adapters that resume
   * only): what the agent did (its text, the tools it called with their results) up to the ask,
   * whose answer is the last `call` entry. The adapter goes on from there: an LLM adapter renders
   * it as the conversation so far; the scripted adapter serves its tool results again.
   */
  transcript?: TranscriptEntry[];
};

/**
 * What a call returns. `usage`, when given, replaces the sum of the events' `usage`: this turn's,
 * when an ask divided the call into turns (the engine adds the earlier turns').
 */
export type AgentResult = {
  outputs: Record<string, unknown>;
  summary?: string;
  usage?: AgentUsage;
};

/**
 * An event of a call's stream. `usage` events carry increments; tool events are reported by the
 * adapter for every tool it calls. The stream ends with one `result`.
 */
export type AgentEvent =
  | { type: "text"; text: string }
  | { type: "tool"; name: string; input?: unknown; output?: unknown; error?: string }
  | { type: "usage"; usage: AgentUsage }
  | ({ type: "result" } & AgentResult);

/**
 * The agent-adapter port. `run` streams the call's events, ending with its result; an error thrown
 * by the stream fails the call (no retries). The signal aborts when the state exits, on cancel or
 * at the agent's timeout: the adapter stops its agent (a child process, a remote session) then.
 */
export type AgentAdapter = {
  /**
   * The adapter goes on from `call.transcript`. Only then does a mid-call ask whose form is open
   * end the call's turn: the `ask` tool throws, the call's signal aborts, and a fresh call follows
   * the answer, even after a reload. Otherwise the ask waits inside the call, and a reload while
   * it waits fails the visit.
   */
  resumes?: boolean;
  /**
   * The adapter's own model for each tier (the claude preset's: small, normal, big); the host's
   * `tiers` (createAgents) win over them.
   */
  tiers?: TierModels;
  /** The adapter passes `call.agent.effort` on to its agent; otherwise an effort is ignored. */
  effort?: boolean;
  run(call: AgentCall, options: { signal: AbortSignal }): AsyncIterable<AgentEvent>;
  /**
   * Why the adapter cannot run on this runtime (the CLI adapter where processes cannot be
   * spawned), or undefined. A run whose agent states it would serve is refused at start.
   */
  unavailable?(): string | undefined;
};

/**
 * A stream of events from a push source (a child process's output, RPC notifications):
 * `start(emit, signal)` wires the source and resolves with the result (or rejects). Events emitted
 * after it settles are dropped; an abort ends the stream with the signal's reason.
 */
export function eventStream(
  start: (emit: (event: AgentEvent) => void, signal: AbortSignal) => Promise<AgentResult>,
  signal: AbortSignal,
): AsyncIterable<AgentEvent> {
  return {
    async *[Symbol.asyncIterator]() {
      const queue: AgentEvent[] = [];
      let done = false;
      let failure: { error: unknown } | undefined;
      let wake: () => void = () => {};
      const notify = () => wake();
      const emit = (event: AgentEvent) => {
        if (done) return;
        queue.push(event);
        notify();
      };
      const onAbort = () => {
        if (done) return;
        done = true;
        failure = { error: signal.reason ?? new Error("aborted") };
        notify();
      };
      signal.addEventListener("abort", onAbort, { once: true });
      if (signal.aborted) onAbort();
      else {
        start(emit, signal).then(
          (result) => {
            if (done) return;
            queue.push({ type: "result", ...result });
            done = true;
            notify();
          },
          (error) => {
            if (done) return;
            failure = { error };
            done = true;
            notify();
          },
        );
      }
      try {
        while (true) {
          while (queue.length) yield queue.shift() as AgentEvent;
          if (done) break;
          await new Promise<void>((resolve) => {
            wake = resolve;
          });
        }
        while (queue.length) yield queue.shift() as AgentEvent;
        if (failure) throw failure.error;
      } finally {
        done = true;
        signal.removeEventListener("abort", onAbort);
      }
    },
  };
}
