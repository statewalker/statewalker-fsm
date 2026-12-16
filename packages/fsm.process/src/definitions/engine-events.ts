// The events the engine itself sends to a chart, the one definition of their names: a chart routes
// them like any event without declaring them (`toValidatorConfig` declares them for
// fsm-validator), and the engine (core) sends them under these names.

/** The events the engine sends, by name. */
export const ENGINE_EVENTS = {
  /** A failed step check commits it; a chart routes it like any event. */
  failed: "failed",
  /** A failed child sends it to the state that spawned it. */
  childFailed: "childFailed",
  /** A state's timeout timer fires it. */
  timedOut: "timedOut",
  /** A cancel delivers it; a chart may handle it (a compensation state). */
  cancel: "cancel",
} as const;

/** The name of an event the engine sends. */
export type EngineEvent = (typeof ENGINE_EVENTS)[keyof typeof ENGINE_EVENTS];

/** What each engine event means, as a chart's `events` would describe it. */
export const ENGINE_EVENT_DESCRIPTIONS: Record<EngineEvent, string> = {
  failed: "The engine's step check failed.",
  childFailed: "A spawned child process failed.",
  timedOut: "The state timed out.",
  cancel: "The run is cancelled.",
};
