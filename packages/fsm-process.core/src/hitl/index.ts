// HITL: state data served as view objects (src/view-objects) through the A2UI profile: a
// hub per run, access through the engine's policy, answers recorded by the engine.
// See modules.json for what it may import.

export type {
  Actor,
  AnswerProperty,
  AnswerSchema,
  AnswerWrite,
  ArchiveReference,
  DataAddress,
  DisplayBlock,
  FileReference,
  InputRequest,
  RequestProperty,
  StateDataRecord,
} from "../core/index.ts";
export {
  FileTransferError,
  type StagedUpload,
  type TransferRefusal,
  type UploadOptions,
} from "../core/index.ts";
export type { A2uiComponent } from "../view-objects/index.ts";
export {
  decodeFrame,
  encodeHello,
  type Hello,
  helloOf,
  surfaceChangeOf,
  withHelloClient,
} from "./a2ui-frames.ts";
export {
  type AnswerScript,
  AnswerScriptError,
  type AnswerScriptPlayer,
  type AnswerStep,
  answerScriptPlayer,
  decodeAnswerScript,
  encodeAnswerScript,
  type ScriptedAnswer,
  type ScriptedRequest,
} from "./answer-script.ts";
export {
  blockData,
  createStateViews,
  ENGINE_WRITER,
  type RequestRecord,
  type StateViewRecord,
  type StateViews,
  type StateViewsOptions,
  type Surfaces,
} from "./state-views.ts";
export {
  BLOCKS_PATH,
  draftPropertyOf,
  parseSurfaceId,
  REQUEST_PATHS,
  requestAddressOf,
  requestDraftPath,
  SURFACE_ROOT,
  surfaceIdOf,
} from "./surface-model.ts";
