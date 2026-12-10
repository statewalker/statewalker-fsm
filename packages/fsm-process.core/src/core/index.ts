// Core: the gate, step checks, the state context, the event bus and the ports. Depends only on
// @statewalker/fsm and definitions; no I/O of its own (it reaches storage only through ports).

export type {
  AnswerProperty,
  AnswerSchema,
  DataSpecs,
  JsonSchema,
  ProcessState,
  SurfaceComponent,
} from "../definitions/index.ts";
export { answerSchemaProblems } from "../definitions/index.ts";
export * from "./adapters.ts";
export * from "./agent-states.ts";
export * from "./bus.ts";
export type * from "./context.ts";
export * from "./engine.ts";
export type * from "./events.ts";
export { Gate, type GateTarget, type HeldProposal, type PendingProposal } from "./gate.ts";
export {
  CHILD_FAILED,
  type CommittedStep,
  FAILED,
  type InstanceEnd,
  type InstanceState,
  SpawnError,
  type StepCheck,
  type VisitRef,
} from "./instance.ts";
export * from "./layout.ts";
export * from "./ports.ts";
export {
  answerProblem,
  type DataAddress,
  type DataOutcome,
  type DataRefusal,
  RequestExpiredError,
  RequestWithdrawnError,
  type StateDataItem,
  toBlocks,
} from "./state-data.ts";
export { TIMED_OUT, type Timer } from "./timers.ts";
