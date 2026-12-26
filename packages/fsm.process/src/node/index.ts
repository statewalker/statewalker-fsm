// The Node entry (`@statewalker/fsm.process/node`): what a Node host adds to the portable
// engine. The only module that may import `node:*` (see modules.json).

export { type CliIo, runCli, USAGE } from "./cli.ts";
export {
  type CliAdapterOptions,
  cliAdapter,
  expandTemplate,
} from "./cli-agent/adapter.ts";
export {
  AGENT_ENV,
  MCP_SERVER,
  mcpToolName,
  PLACEHOLDERS,
  type Placeholder,
  SUBMIT_TOOL,
} from "./cli-agent/contract.ts";
export {
  CLAUDE_TIERS,
  type CliLineEvent,
  type CliParser,
  type CliParserFactory,
  type CommandTemplate,
  claudeParser,
  codexParser,
  PRESETS,
  type Preset,
  type PresetName,
  textParser,
} from "./cli-agent/presets.ts";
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
  type EngineServer,
  type EngineServerOptions,
  serveEngine,
  type WebSocketServerLike,
} from "./engine-server.ts";
export {
  createNodeHost,
  type HostAgents,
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
export { workerThreadLoader, workerThreadRuntime } from "./worker-threads.ts";
