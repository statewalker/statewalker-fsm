// History: the run history, log streams, restore, replay, alternatives and migration.
// See modules.json for what it may import.

export { createStamper, isStamp, stampTime, utf8Decode, utf8Text } from "../core/index.ts";
export { type AlternativeOptions, alternativeBranch } from "./alternatives.ts";
export {
  ArchivedRunError,
  ArchiveRefusedError,
  type ArchiveStore,
  type DependentsGuard,
  IncompleteAlternativesError,
  NoArchiveStoreError,
  ReloadRefusedError,
} from "./archive.ts";
export { writeCheckpoint } from "./checkpoint.ts";
export type { EndedInstance } from "./ended-instances.ts";
export type * from "./entries.ts";
export {
  createHistory,
  type History,
  type HistoryOptions,
  type OpenedArchive,
  type OpenedFile,
  REPACK_AT_END,
  REPACK_EVERY,
  REPACK_MAX_OBJECTS,
  REPACK_OBJECTS_PER_COMMIT,
  type RepackSettings,
  type RestoreOptions,
  type RunState,
  repackCost,
} from "./history.ts";
export { HistoryLog, type LogOptions, type LogWriter, type ReadOptions } from "./log.ts";
export type { HistoryPage, LastPageQuery, PageQuery } from "./pages.ts";
export {
  checkHistoryQuery,
  FOLD_ENTRY_BYTES,
  HISTORY_FACT_TABLES,
  HISTORY_QUERY_LIMITS,
  HistoryFactFold,
  type HistoryFactTable,
  HistoryQueryLimitError,
  type HistoryQueryLimits,
  type HistoryQueryResult,
  type HistoryQueryRows,
  historyFacts,
  NAMED_QUERY_TABLES,
  NAMED_TABLES,
  type NamedHistoryQuery,
  narrowLimits,
  OPEN,
  positionAt,
  queryFacts,
  queryHistory,
} from "./queries.ts";
export * from "./records.ts";
export type * from "./repository.ts";
export { ARCHIVE_FORMATS, ARCHIVE_TYPES } from "./repository.ts";
export { commitStamp, listIndexedRuns, readIndexEntry, readRunRecord } from "./run-files.ts";
export { holdsContent } from "./same-content.ts";
export type { VisitCheckpoint } from "./visit-checkpoints.ts";
export { byStart, type TimelineVisit, VisitFold } from "./visits.ts";
export {
  type ContentRef,
  REF_LAYOUT,
  REF_THRESHOLD,
  refersByContent,
  writeRefOf,
} from "./write-refs.ts";
