// The recordings an alternative's agent states replay (Restart from here with recorded agents): the
// call of the same instance, state, visit and number in the run the alternative branched from,
// after the branch point, with the files it wrote. Give it to the agents module's `recordedAdapter`.
import type { RecordedCall, RecordedCalls } from "../core/index.ts";
import type { AgentEntry, History, HistoryEntry } from "../history/index.ts";

/** Finds a call's recording in the original of the alternative it runs in; none elsewhere. */
export function recordedCalls(history: History): RecordedCalls {
  return async (source) => {
    const link = (await history.record(source.run))?.alternativeOf;
    if (!link) return undefined;
    const entries: HistoryEntry[] = [];
    for await (const e of history.entries(link.run, source.instance, link.stamp)) entries.push(e);
    const i = entries.findIndex(
      (e) =>
        e.type === "agent" &&
        e.state === source.state &&
        e.visit === source.visit &&
        e.call === source.call,
    );
    if (i < 0) return undefined;
    const call = entries[i] as AgentEntry;
    // The files it wrote: the write entries just before it, back to the instance's previous step
    // or call.
    const files: RecordedCall["files"] = [];
    for (let j = i - 1; j >= 0; j--) {
      const e = entries[j];
      if (e.type === "step" || e.type === "agent") break;
      if (e.type === "write" && !e.shared) {
        files.unshift({ path: e.path, content: await history.writeContent(link.run, e) });
      }
    }
    return {
      ...(call.outputs ? { outputs: call.outputs } : {}),
      ...(call.summary !== undefined ? { summary: call.summary } : {}),
      ...(call.usage ? { usage: call.usage } : {}),
      ...(call.error ? { error: call.error } : {}),
      files,
    };
  };
}
