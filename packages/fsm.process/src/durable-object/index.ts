// The Durable Object entry (`@statewalker/fsm.process/durable-object`): what a host on
// workerd, CellD or CellB adds to the portable engine. It imports nothing from Cloudflare: the
// runtime's objects are passed in, typed by ./types.ts.

/** Moved to core (statewalker/statewalker-root#770); kept here for the hosts that import it. */
export { mountedRunStore } from "../core/index.ts";
export {
  type ArchiveOption,
  folderArchiveStore,
  OBJECT_ARCHIVE,
  type ObjectArchive,
  objectArchive,
  type R2ArchiveStoreOptions,
  type R2BucketLike,
  type R2MultipartUploadLike,
  type R2ObjectBodyLike,
  type R2ObjectLike,
  r2ArchiveStore,
} from "./archive-store.ts";
export { ATTACHMENT_VERSION, type ConnectionAttachment } from "./attachment.ts";
export { type AlarmClock, alarmClock } from "./clock.ts";
export {
  BeginRefusedError,
  type BeginState,
  type DependentsClient,
  type DependentsGuard,
  dependentsClient,
  RUN_DEPENDENTS,
  withDependent,
} from "./dependents.ts";
export {
  directoryLibrary,
  type FetcherLike,
  RunDirectory,
  type RunDirectoryClient,
  type RunDirectoryOptions,
  runDirectoryClient,
} from "./directory.ts";
export { EngineObject, type EngineObjectOptions } from "./engine-object.ts";
export {
  decodeDelivery,
  decodeTask,
  deliveryOf,
  encodeMessage,
  type JobDelivery,
  JobRunner,
  type JobRunnerOptions,
  type JobTask,
  runnerExecutor,
  taskId,
} from "./job-runner.ts";
export { durableObjectRunLock } from "./lock.ts";
export {
  DURABLE_OBJECT_MEMORY_PROFILE,
  type DurableObjectMemoryProfile,
} from "./memory-profile.ts";
export {
  objectFetch,
  runOfGitUrl,
  type ShallowRestartOptions,
  shallowRestartCopy,
} from "./restart-shallow.ts";
export {
  copyOptionsOf,
  fetchRunCopy,
  RUN_BUNDLE,
  RUN_CALLS,
  RUN_RESTART,
  restartAcrossObjects,
  runObjectApi,
  serveRunBundle,
  serveRunCall,
  serveRunRestart,
} from "./run-calls.ts";
export {
  fetchRestartPoint,
  RUN_GIT,
  RUN_GIT_PROTOCOL,
  RUN_POINT,
  runGitPath,
  runGitUrl,
  serveRunGit,
  serveRunPoint,
} from "./run-git-route.ts";
export { RunObject, type RunObjectOptions, type WebSocketPairLike } from "./run-object.ts";
export { EVENT_SLICE, eventPacer } from "./slice.ts";
export {
  normalizePath,
  SQL_LAYOUT,
  SQL_LAYOUT_VERSION,
  type SqlFileInfo,
  type SqlFileStats,
  type SqlFiles,
  type SqlRunStore,
  type SqlRunStoreOptions,
  sqlRunStore,
} from "./sql-store.ts";
export type * from "./types.ts";
export {
  type Channel,
  type ChannelHandler,
  type ChannelRoute,
  type HibernatingConnections,
  hibernatingConnections,
} from "./websockets.ts";
export {
  SHIM,
  type WorkerCodeLike,
  type WorkerLoaderLike,
  type WorkerLoaderProcessLoaderOptions,
  workerLoaderProcessLoader,
} from "./worker-loader.ts";
