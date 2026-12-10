// HITL: state data served as @statewalker/shared-views view objects through the A2UI profile: a
// hub per run, access through the engine's policy, answers recorded by the engine.
// See modules.json for what it may import.
export type { A2uiComponent } from "@statewalker/shared-views";
export type {
  Actor,
  AnswerProperty,
  AnswerSchema,
  AnswerWrite,
  InputRequest,
  StateDataRecord,
} from "../core/index.ts";
export {
  createStateViews,
  ENGINE_WRITER,
  pointer,
  type RequestRecord,
  type StateViewRecord,
  type StateViews,
  type StateViewsOptions,
  type Surfaces,
  surfaceIdOf,
} from "./state-views.ts";
