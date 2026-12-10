// What a state's exit runs (statewalker-root#695): its exit handler (`exits/`), then the cleanups
// its visit recorded with `ctx.onExit`, newest first, each marked done once it ran. The records'
// shape is exit-records.ts's.
import type { ExitContext, StateContext } from "./context.ts";
import { BUILT_IN_CLEANUPS, type CleanupRecord } from "./exit-records.ts";
import type { ProcessModule } from "./ports.ts";

/** The part of a handler's context an exit handler and a cleanup kind are given. */
export const exitContext = (ctx: StateContext): ExitContext => ({
  state: ctx.state,
  visit: ctx.visit,
  files: ctx.files,
  variables: ctx.variables,
  item: ctx.item,
  shared: ctx.shared,
  log: ctx.log,
  now: ctx.now,
});

/** A built-in cleanup's `params.path`. */
function pathOf(record: CleanupRecord): string {
  const path = record.params.path;
  if (typeof path !== "string" || !path) {
    throw new Error(`${record.kind} needs params.path, a path in the instance's files`);
  }
  return path;
}

/** Runs one cleanup: a built-in kind, or the process's `cleanups[kind]`. */
export async function runCleanup(
  record: CleanupRecord,
  module: Pick<ProcessModule, "cleanups">,
  ctx: ExitContext,
): Promise<void> {
  switch (record.kind) {
    case BUILT_IN_CLEANUPS.removeFolder:
      return ctx.files.removeFolder(pathOf(record));
    case BUILT_IN_CLEANUPS.removeFile:
      await ctx.files.remove(pathOf(record));
      return;
    default: {
      const kind = module.cleanups?.[record.kind];
      if (typeof kind !== "function") throw new Error(`no cleanup kind "${record.kind}"`);
      await kind(structuredClone(record.params), ctx);
    }
  }
}
