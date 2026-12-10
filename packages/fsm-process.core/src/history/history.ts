// The history of runs over a run store: the extension that writes every instance's entries as the
// engine runs, and the reader.
import type { Engine, Extension, RunStore } from "../core/index.ts";
import type { HistoryEntry, UnstampedEntry } from "./entries.ts";
import { HistoryLog, type LogOptions, type LogWriter, type ReadOptions } from "./log.ts";
import { createStamper } from "./stamps.ts";

export type History = {
  /** Plug into an engine: each instance's start, steps and end become stamped entries. */
  extension: Extension;
  /** A writer of one instance's log. */
  writer(run: string, instance: string): LogWriter;
  /** One instance's entries after `since`, across its chunks; follows a live one on request. */
  entries(
    run: string,
    instance: string,
    since?: string,
    options?: ReadOptions,
  ): AsyncIterable<HistoryEntry>;
};

export function createHistory(runStore: RunStore, options: LogOptions = {}): History {
  const log = new HistoryLog(runStore, options);
  const extension: Extension = (engine: Engine) => {
    const runs = new Map<string, { stamp: () => string; writers: Map<string, LogWriter> }>();
    const record = async (run: string, entry: UnstampedEntry) => {
      let state = runs.get(run);
      if (!state) {
        state = { stamp: createStamper(engine.ports.clock), writers: new Map() };
        runs.set(run, state);
      }
      let writer = state.writers.get(entry.instance);
      if (!writer) {
        writer = log.writer(run, entry.instance);
        state.writers.set(entry.instance, writer);
      }
      await writer.append({ stamp: state.stamp(), ...entry } as HistoryEntry);
    };
    engine.bus.on("instance.started", ({ run, ...rest }) =>
      record(run, { type: "start", ...rest }),
    );
    engine.bus.on("step", ({ run, ...rest }) => record(run, { type: "step", ...rest }));
    engine.bus.on("instance.ended", async ({ run, ...rest }) => {
      await record(run, { type: "end", ...rest });
      const state = runs.get(run);
      state?.writers.delete(rest.instance);
      if (state && state.writers.size === 0) runs.delete(run);
    });
  };
  return {
    extension,
    writer: (run, instance) => log.writer(run, instance),
    entries: (run, instance, since, readOptions) => log.entries(run, instance, since, readOptions),
  };
}
