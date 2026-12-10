// The transcript of an agent call that spans turns (statewalker/statewalker-fsm#152). A mid-call
// `ask` whose form is still open ends the call's turn: the turn's job ends `done`, its outcome
// holding the turn's slice of the transcript (what the call did in that turn, and the ask it waits
// on). When the form closes, the next turn is a fresh call given the whole transcript, the ask's
// answer added as its tool result. The one owner of the format: its types, its versioned codec,
// the writer of one turn's slice and the reader joining the slices.
import type { AgentUsage } from "./agent-states.ts";
import type { Answer } from "./context.ts";

export const TRANSCRIPT_VERSION = 1;

/**
 * One entry of a transcript, in the order it happened:
 * - `text`, `tool`: an event the adapter streamed (a tool it reported, with input and output);
 * - `call`: a tool of the call's tool set the engine served, with its result: what a stand-in
 *   re-run from its start is served again;
 * - `turn`: the end of a turn, with its usage.
 */
export type TranscriptEntry =
  | { type: "text"; text: string }
  | { type: "tool"; name: string; input?: unknown; output?: unknown; error?: string }
  | { type: "call"; tool: string; input: unknown; output?: unknown; error?: string }
  | { type: "turn"; usage?: AgentUsage };

/** The ask that ended a turn: its request id (the form to watch) and its tool input. */
export type PendingAsk = { tool: string; id: string; input: unknown };

/** One turn's slice, as stored in its job's outcome (version 1). */
export type TranscriptSlice = {
  version: 1;
  entries: TranscriptEntry[];
  /** The ask the turn ended on. */
  pending: PendingAsk;
  /**
   * The files of the call's view it first changed in this turn, each with its text before the
   * call (`null`: it did not exist): the call's end undoes the changes that are not outputs.
   */
  touched?: Record<string, string | null>;
};

/** The turns before the current one, joined, every ask answered: what a later turn is given. */
export type Transcript = {
  entries: TranscriptEntry[];
  touched: Record<string, string | null>;
};

/** What an ask's form gave: its answer, or why it closed without one. */
export type AskClosed = { answer: Answer } | { error: string };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Decodes a stored slice; throws on another version or shape. */
export function decodeSlice(value: unknown): TranscriptSlice {
  if (
    !isRecord(value) ||
    value.version !== TRANSCRIPT_VERSION ||
    !Array.isArray(value.entries) ||
    !isRecord(value.pending) ||
    typeof value.pending.id !== "string" ||
    typeof value.pending.tool !== "string" ||
    (value.touched !== undefined && !isRecord(value.touched))
  ) {
    throw new Error(`not an agent transcript slice of version ${TRANSCRIPT_VERSION}`);
  }
  return structuredClone(value) as TranscriptSlice;
}

/** A slice as stored (a job outcome's `transcript`). */
export function encodeSlice(slice: TranscriptSlice): unknown {
  return structuredClone(slice);
}

/** The ask a stored slice waits on; undefined without a slice (the call's last turn). */
export function pendingOf(stored: unknown): PendingAsk | undefined {
  return stored === undefined ? undefined : decodeSlice(stored).pending;
}

/** What the `ask` tool returns for an answer: its tool result. */
export function askResult(answer: Answer): unknown {
  return answer.action === "accept"
    ? { action: "accept", value: answer.value, answeredBy: answer.answeredBy }
    : { action: "decline", reason: answer.reason, answeredBy: answer.answeredBy };
}

/** Joins the stored slices of the earlier turns, in order, each ask's result given by `closed`. */
export function joinSlices(stored: unknown[], closed: (ask: PendingAsk) => AskClosed): Transcript {
  const out: Transcript = { entries: [], touched: {} };
  for (const value of stored) {
    const slice = decodeSlice(value);
    out.entries.push(...slice.entries);
    const result = closed(slice.pending);
    out.entries.push({
      type: "call",
      tool: slice.pending.tool,
      input: slice.pending.input,
      ...("answer" in result ? { output: askResult(result.answer) } : { error: result.error }),
    });
    for (const [path, was] of Object.entries(slice.touched ?? {})) {
      if (!(path in out.touched)) out.touched[path] = was;
    }
  }
  return out;
}

/** How many asks a transcript holds: a later turn numbers its asks after them. */
export function asksIn(t: Transcript | undefined): number {
  return (t?.entries ?? []).filter((e) => e.type === "call" && e.tool === "ask").length;
}

/** The usage of the turns a transcript holds, summed per key. */
export function transcriptUsage(t: Transcript | undefined): AgentUsage {
  const sum: AgentUsage = {};
  for (const e of t?.entries ?? []) {
    if (e.type !== "turn") continue;
    for (const [k, v] of Object.entries(e.usage ?? {})) sum[k] = (sum[k] ?? 0) + v;
  }
  return sum;
}

/** A copy of an entry as data; a tool result or input that is no data is kept as an error. */
function asData(e: TranscriptEntry): TranscriptEntry {
  try {
    return structuredClone(e);
  } catch (error) {
    if (e.type !== "call" && e.type !== "tool") throw error;
    const { output: _output, input: _input, ...rest } = e;
    let input: unknown;
    try {
      input = structuredClone(e.input);
    } catch {
      input = undefined;
    }
    return {
      ...structuredClone(rest),
      ...(input !== undefined ? { input } : e.type === "call" ? { input: null } : {}),
      error: `not data: ${(error as Error)?.message ?? error}`,
    } as TranscriptEntry;
  }
}

/** Writes one turn's slice. */
export function sliceWriter() {
  const entries: TranscriptEntry[] = [];
  return {
    /** Adds a copy; a tool's result (or input) that is no data is kept as an error. */
    add(e: TranscriptEntry) {
      entries.push(asData(e));
    },
    /** The slice of a turn that ended on `pending`, with the files it first touched. */
    end(
      pending: PendingAsk,
      usage: AgentUsage,
      touched: Record<string, string | null>,
    ): TranscriptSlice {
      return {
        version: TRANSCRIPT_VERSION,
        entries: [...entries, { type: "turn", ...(Object.keys(usage).length ? { usage } : {}) }],
        pending: structuredClone(pending),
        ...(Object.keys(touched).length ? { touched: structuredClone(touched) } : {}),
      };
    },
  };
}

/**
 * Serves a transcript's engine-served tool results again, in call order (a stand-in re-run from
 * its start): `next(tool)` gives the recorded result of the next call, or undefined once they are
 * all served (the call goes on live). A call of another tool than recorded is a divergence.
 */
export function toolReplay(entries: TranscriptEntry[] | undefined) {
  const calls = (entries ?? []).filter(
    (e): e is Extract<TranscriptEntry, { type: "call" }> => e.type === "call",
  );
  let at = 0;
  return {
    get replaying() {
      return at < calls.length;
    },
    next(tool: string): { output?: unknown; error?: string } | undefined {
      if (at >= calls.length) return undefined;
      const c = calls[at++];
      if (c.tool !== tool) {
        throw new Error(`the call diverged from its transcript: ${tool} where ${c.tool} was`);
      }
      return c.error !== undefined ? { error: c.error } : { output: structuredClone(c.output) };
    },
  };
}
