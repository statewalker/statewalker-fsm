// @statewalker/fsm.process-dap: a Debug Adapter Protocol adapter over the FSM process engine API
// (statewalker-root#646). Portable: the session and the framing; `./node` adds the connector that
// launches runs in a Node host and attaches to an engine server.
export {
  conditionProblem,
  isUnreadable,
  parseFunctionBreakpoint,
  type Unreadable,
} from "./breakpoints.ts";
export { type ByteSource, encodeMessage, readMessages } from "./protocol.ts";
export { type ByteSink, type ServedDap, serveDap } from "./serve.ts";
export {
  CAPABILITIES,
  type DapConnector,
  type DapOutgoing,
  type DapRequest,
  DapSession,
  type DapTarget,
} from "./session.ts";
