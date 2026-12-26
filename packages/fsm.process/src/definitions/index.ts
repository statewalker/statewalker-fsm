// Definitions: the process library, manifests, charts, bundles and the build's checks.
// Portable: no `node:` imports (see modules.json).

export {
  AGENT_EFFORTS,
  AGENT_TIERS,
  type AgentEffort,
  type AgentTier,
  agentModelChoiceOf,
  agentModelProblems,
  isAgentEffort,
  isAgentTier,
  type TierModels,
} from "./agent-models.ts";
export {
  type BuildOptions,
  type BuildResult,
  buildLibrary,
  ENTRY_FILE,
  generateEntry,
} from "./build.ts";
export {
  BUNDLE_FILES,
  BundleLoadError,
  type BundleLoadErrorCode,
  type BundleManifest,
  bundleFiles,
  decodeBundleManifest,
  definitionHash,
  loadBundle,
  type ProcessBundle,
  type Provenance,
} from "./bundle.ts";
export {
  type BundleInput,
  type Bundler,
  type BundlerProblem,
  type EsbuildApi,
  esbuildBundler,
} from "./bundler.ts";
export {
  agentBlockOf,
  FILE_READING_TOOL,
  FILE_WRITING_TOOL,
  INDIRECT_WRITING_TOOLS,
  indexStates,
  normalizeChart,
  normalizeEvent,
  type StateNode,
} from "./chart.ts";
export { BUILT_IN_CLEANUP_KINDS, BUILT_IN_CLEANUPS } from "./cleanup-kinds.ts";
export { continuationId, continuesOn, continuingEvents } from "./continuation.ts";
export {
  affects,
  covers,
  type DataKey,
  type DataKind,
  dataKey,
  folderPattern,
  isDataKey,
  isWatch,
  KEY_RULES,
  type KeyRules,
  kindOf,
  listCovered,
  parseKey,
  related,
} from "./data-keys.ts";
export {
  ENGINE_EVENT_DESCRIPTIONS,
  ENGINE_EVENTS,
  type EngineEvent,
} from "./engine-events.ts";
export {
  type CompiledEntry,
  type CompiledTable,
  type CompiledTemplate,
  celText,
  chartVariableSchemas,
  compileTable,
  DEFAULT_REASK_EVENT,
  DEFAULT_ROUNDS_EVENT,
  type EntryPlan,
  evaluateEntry,
  evaluateTable,
  evaluateWithShared,
  fromCel,
  hasInterpolation,
  hasMarkdownHeading,
  normalizeTableSpawn,
  normalizeTableWrites,
  normalizeText,
  parseTemplate,
  reaskFormsOf,
  reaskReasonOf,
  renderTemplate,
  roundsCounterOf,
  roundsEventOf,
  sendBackEventOf,
  sortListBy,
  TABLE_FUNCTIONS,
  TABLE_ROOTS,
  type TableData,
  type TableOutcome,
  type TableProblem,
  type TableSource,
  TRIGGER_REASK_REASON,
  type TriggerReask,
  tableEvents,
  tableFires,
  toCel,
  triggerReaskOf,
  triggerReaskOutcome,
} from "./event-tables.ts";
export { canonicalJson, sha256Hex } from "./hash.ts";
export {
  INSTANCE_PATH_RULE,
  instanceFolderPath,
  instancePathProblem,
  notAnInstancePath,
} from "./instance-paths.ts";
export {
  BUNDLE_FORMAT,
  isChildIdWidth,
  KNOWN_BUNDLE_FORMATS,
  MAX_CHILD_ID_WIDTH,
  manifestProblems,
} from "./manifest.ts";
export {
  type BundledMigrationStep,
  chartKeysOf,
  MIGRATIONS_EXPORT,
  type Migrate,
  type MigrateContext,
  type MigrateInput,
  type MigrateResult,
  type MigrationStep,
  readMigrationSteps,
  stepId,
  stepsBetween,
} from "./migrations.ts";
export { ParametersError, startParameters } from "./parameters.ts";
export {
  declaredFileOf,
  isPathPattern,
  type ListableFiles,
  listMatching,
  matchesPathPattern,
  pathPatternProblem,
  patternFolder,
} from "./path-patterns.ts";
export {
  ACTOR_KINDS,
  type ActorKind,
  type AddressedActor,
  type Addressee,
  ANSWERER_KINDS,
  type AnswererKind,
  type AnswerProperty,
  type AnswerSchema,
  type AskSpec,
  answerSchemaProblems,
  type ChoiceOption,
  type FileLimits,
  type FilesProperty,
  isInnerPath,
  normalizeAsk,
  normalizeAsks,
  type OnExpiry,
  OTHER_CHOICE,
  REQUEST_KINDS,
  type RequestAddressee,
  type RequestKind,
  type RequestProperty,
  type StateSurfaces,
  type SurfaceComponent,
} from "./requests.ts";
export { type BuildRuleId, buildRules } from "./rules.ts";
export { checkSchema } from "./schema.ts";
export { agentTimeoutMs, isVariablePath, parseDuration } from "./timers.ts";
export {
  type Emit,
  evaluateTrigger,
  evaluateWith,
  isTriggerDecl,
  type ListEntry,
  type ObserveTrigger,
  observe,
  type Proposal,
  type SubscribeTrigger,
  snapshotPlan,
  subscribe,
  TRIGGERS_MODULE,
  type TriggerDecl,
  type TriggerInput,
  type TriggerResult,
  type TriggerView,
  triggerRuntimeSource,
  triggersModuleSource,
  watchFolder,
} from "./trigger-api.ts";
export type * from "./types.ts";
export { CONTRACT_PACKAGE, validateLibrary } from "./validate.ts";
