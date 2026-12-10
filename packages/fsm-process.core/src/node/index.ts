// The Node entry (`@statewalker/fsm-process.core/node`): what a Node host adds to the portable
// engine. The only module that may import `node:*` (see modules.json).

export { type CliIo, runCli, USAGE } from "./cli.ts";
export {
  type Channel,
  type Connection,
  connectChannels,
  type ServeConnectionOptions,
  serveConnection,
  stdioTransport,
  type Transport,
  type WebSocketLike,
  webSocketTransport,
} from "./connectors.ts";
export {
  createNodeHost,
  type HostedRun,
  type NodeHost,
  type NodeHostOptions,
  type OpenRequest,
  RunLockedError,
} from "./host.ts";
export {
  abandonLease,
  LEASE_VERSION,
  type LeaseOptions,
  type LeaseRecord,
  leaseRunLock,
  readLease,
} from "./lease.ts";
export { nodeBundler, readLibrary } from "./library.ts";
export { nodeRunStore } from "./run-store.ts";
