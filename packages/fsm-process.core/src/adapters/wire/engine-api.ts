// The engine API over webrun-rpc: one MessageTarget (a MessagePort, or a channel of a Node
// connector's multiplexer, `{ ch: "api" }`) carries every operation, each made by the actor the
// connection authenticated. Calls are serveMethods / methodsClient on the channel `fsm-process.api`;
// `watch` is a streaming call (listenBidi / callBidi) of the same port.
import {
  callBidi,
  listenBidi,
  type MessageTarget,
  methodsClient,
  NO_TIMEOUT,
  serveMethods,
} from "@statewalker/webrun-rpc";
import type { Actor } from "../../core/index.ts";
import {
  type ActorApi,
  ENGINE_API_METHODS,
  type EngineApi,
  type EngineApiEvent,
} from "../../debug/index.ts";

const CHANNEL = "fsm-process.api";
const WATCH = "fsm-process.api.watch";
const CALLS = ENGINE_API_METHODS.filter((name) => name !== "watch");
type Calls = Omit<ActorApi, "watch">;

/**
 * Serves `api` on `port`, every call made by `actor` (who the connection's peer is, as the host
 * authenticated it). Returns the teardown.
 */
export function serveEngineApi(port: MessageTarget, api: EngineApi, actor: Actor): () => void {
  const bound = api.as(actor);
  (port as { start?: () => void }).start?.();
  const stopCalls = serveMethods<Calls>(port, bound, { channelName: CHANNEL, methods: CALLS });
  const stopWatch = listenBidi<never, EngineApiEvent>(
    port,
    (_input, params) => bound.watch(String(params.run)),
    (params) => params.watch === WATCH && typeof params.run === "string",
  );
  return () => {
    stopCalls();
    stopWatch();
  };
}

/** The client of {@link serveEngineApi}: the engine API as the connection's actor. */
export function connectEngineApi(port: MessageTarget): ActorApi {
  (port as { start?: () => void }).start?.();
  // A cancel waits for the run to end (its grace period): calls wait as long as the port lives.
  const calls = methodsClient<Calls>(port, {
    channelName: CHANNEL,
    methods: CALLS,
    timeout: NO_TIMEOUT,
  });
  return {
    ...calls,
    watch: (run: string) => callBidi<never, EngineApiEvent>(port, [], { watch: WATCH, run }),
  } as ActorApi;
}
