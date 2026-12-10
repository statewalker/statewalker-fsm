// The recorded adapter: an alternative's agent states replay the results the original run's agents
// gave, without calling an agent (Restart from here with recorded agents). Where the recording comes
// from is the host's: the debug module's `recordedCalls(history)` finds it in the original run.
import type { AgentUsage } from "../core/index.ts";
import type { AgentAdapter, AgentCallSource } from "./port.ts";

/** A call as the original run recorded it: its result (or failure) and the files it wrote. */
export type RecordedCall = {
  outputs?: Record<string, unknown>;
  summary?: string;
  usage?: AgentUsage;
  /** Why the original call failed: the replay fails the same way. */
  error?: string;
  /** The instance's files the call wrote (their text) or removed (`null`), relative to its data. */
  files: Array<{ path: string; content: string | null }>;
};

/** Finds the recorded call of the same instance, state, visit and call number; undefined: none. */
export type RecordedCalls = (source: AgentCallSource) => Promise<RecordedCall | undefined>;

const encoder = new TextEncoder();

/** An adapter replaying recorded calls; a call without a recording fails. */
export function recordedAdapter(find: RecordedCalls): AgentAdapter {
  return {
    async *run(call, { signal }) {
      signal.throwIfAborted();
      const { process, state, visit, call: n } = call.source;
      const recorded = await find(call.source);
      if (!recorded) {
        throw new Error(`no recorded call for ${process}/${state}, visit ${visit}, call ${n}`);
      }
      if (recorded.error) throw new Error(`the recorded call failed: ${recorded.error}`);
      for (const { path, content } of recorded.files) {
        if (content === null) await call.files.remove(`/${path}`);
        else await call.files.write(`/${path}`, [encoder.encode(content)]);
      }
      signal.throwIfAborted();
      yield {
        type: "result",
        outputs: structuredClone(recorded.outputs ?? {}),
        ...(recorded.summary !== undefined ? { summary: recorded.summary } : {}),
        ...(recorded.usage ? { usage: { ...recorded.usage } } : {}),
      };
    },
  };
}
