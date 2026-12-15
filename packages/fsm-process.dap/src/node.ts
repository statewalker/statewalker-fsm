// The Node connector (`@statewalker/fsm-process.dap/node`): what `launch` and `attach` open.
//
// launch { home?, library?, process, parameters?, runId?, stopOnEntry? }
//   A Node host over `home` (default `./.fsm-process`, the CLI's) in the adapter's own process:
//   the library folder is built and published when given, and the run starts paused, so the
//   debugger's breakpoints are armed before its first step commits. The host holds the run's lease
//   while the session lasts.
// attach { engine, run }
//   A run on an engine server (`serveEngine`): `engine` is its WebSocket address (`ws://…/connect`),
//   the run reached through the engine API's `api` channel as the server's actor.
// attach { home, run }
//   A stopped run of a home, opened paused by a Node host in the adapter's process (`open`).
import { resolve } from "node:path";
import {
  type Actor,
  buildLibrary,
  connectEngineApi,
  createAgents,
  scriptedAdapter,
  singleUserPolicy,
} from "@statewalker/fsm-process.core";
import {
  connectChannels,
  createNodeHost,
  type NodeHost,
  nodeBundler,
  readLibrary,
  type WebSocketLike,
  webSocketTransport,
} from "@statewalker/fsm-process.core/node";
import type { DapConnector, DapTarget } from "./session.ts";

export type NodeConnectorOptions = {
  /** Who debugs: the actor of the hosts it makes. A person named after the OS user by default. */
  actor?: Actor;
  /** The folder relative paths are read against (the process's working directory by default). */
  cwd?: string;
};

/** A launch or attach argument that is missing or wrong. */
export class LaunchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LaunchError";
  }
}

const text = (args: Record<string, unknown>, name: string): string | undefined => {
  const value = args[name];
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") throw new LaunchError(`"${name}" must be a string`);
  return value;
};

export function nodeConnector(options: NodeConnectorOptions = {}): DapConnector {
  const actor: Actor = options.actor ?? { kind: "person", id: "user" };
  const cwd = options.cwd ?? process.cwd();
  const host = async (args: Record<string, unknown>): Promise<NodeHost> =>
    createNodeHost({
      home: resolve(cwd, text(args, "home") ?? ".fsm-process"),
      actor,
      policy: singleUserPolicy(actor),
      agents: (loader) =>
        createAgents({ adapters: { scripted: scriptedAdapter({ loader }) }, default: "scripted" }),
    });

  return {
    async launch(args) {
      const process = text(args, "process");
      if (!process) throw new LaunchError('launch needs "process": the process to run');
      const parameters = args.parameters;
      if (parameters !== undefined && (typeof parameters !== "object" || parameters === null))
        throw new LaunchError('"parameters" must be an object');
      const h = await host(args);
      try {
        const library = text(args, "library");
        if (library) {
          const built = await buildLibrary(await readLibrary(resolve(cwd, library)), {
            bundler: nodeBundler(),
          });
          const errors = built.issues.filter((i) => i.severity === "error");
          if (!built.valid || errors.length)
            throw new LaunchError(
              `the library ${library} does not build:\n${(errors.length ? errors : built.issues)
                .map((i) => `- ${i.message}`)
                .join("\n")}`,
            );
          await h.publish(built.bundles);
        }
        const api = h.api.as(actor);
        const runId = text(args, "runId");
        const info = await api.start({
          process,
          paused: true,
          ...(parameters ? { parameters: parameters as Record<string, unknown> } : {}),
          ...(runId ? { runId } : {}),
        });
        return { api, run: info.run, close: () => h.close() };
      } catch (error) {
        await h.close();
        throw error;
      }
    },

    async attach(args) {
      const run = text(args, "run");
      if (!run) throw new LaunchError('attach needs "run": the run to debug');
      const engine = text(args, "engine");
      if (engine) return attachEngine(engine, run);
      const h = await host(args);
      try {
        const api = h.api.as(actor);
        // Paused, whatever its debugger left: its breakpoints are set before anything commits.
        await api.open(run, { paused: true });
        return { api, run, close: () => h.close() };
      } catch (error) {
        await h.close();
        throw error;
      }
    },
  };
}

/** The engine API of an engine server, over its WebSocket. */
async function attachEngine(address: string, run: string): Promise<DapTarget> {
  const socket = await openSocket(address);
  const connection = connectChannels(webSocketTransport(socket));
  try {
    const api = connectEngineApi(await connection.open("api"));
    await api.run(run);
    return { api, run, close: () => connection.close() };
  } catch (error) {
    await connection.close();
    throw error;
  }
}

/** Node's own WebSocket client, as the connectors' `WebSocketLike`. */
function openSocket(address: string): Promise<WebSocketLike> {
  return new Promise((resolveSocket, reject) => {
    let socket: WebSocket;
    try {
      socket = new WebSocket(address);
    } catch (error) {
      reject(new LaunchError(`cannot connect to ${address}: ${(error as Error).message}`));
      return;
    }
    const like: WebSocketLike = {
      send: (data) => socket.send(data),
      close: () => socket.close(),
      on(event: "message" | "close" | "error", listener: (...args: never[]) => void) {
        if (event === "message")
          socket.addEventListener("message", (e) =>
            (listener as (data: unknown, isBinary: boolean) => void)(
              e.data,
              typeof e.data !== "string",
            ),
          );
        else if (event === "close") socket.addEventListener("close", () => listener());
        else
          socket.addEventListener("error", () =>
            (listener as (error: Error) => void)(new Error(`the WebSocket ${address} failed`)),
          );
        return like;
      },
    } as WebSocketLike;
    socket.addEventListener("open", () => resolveSocket(like), { once: true });
    socket.addEventListener(
      "error",
      () => reject(new LaunchError(`cannot connect to ${address}`)),
      { once: true },
    );
  });
}
