// The cleanup kinds the engine runs itself (statewalker-root#695): the one definition. A process's
// `cleanups/` exports add kinds of its own, never named after these (validate.ts, P3). The engine
// runs them in core's exits.ts; the records are core's exit-records.ts.

export const BUILT_IN_CLEANUPS = {
  /** Removes a folder of the instance's data, file by file (`params.path`). */
  removeFolder: "removeFolder",
  /** Removes a file of the instance's data (`params.path`). */
  removeFile: "removeFile",
} as const;

/** The names of the built-in kinds. */
export const BUILT_IN_CLEANUP_KINDS: string[] = Object.values(BUILT_IN_CLEANUPS);
