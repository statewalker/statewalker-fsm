// The one connection contract both apps use (statewalker/statewalker-root#768): an engine in the
// page's Worker or on a host over one WebSocket. Here the WebSocket side, against a Node host, with
// the browser's WebSocket class (Node's global one).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { WebSocketServer } from "ws";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import {
  type BrowserWebSocketLike,
  buildLibrary,
  createDebuggerViews,
  createExplorer,
  type EngineConnection,
  fileTransfersClient,
  singleUserPolicy,
  webSocketConnection,
} from "../../src/index.ts";
import {
  createNodeHost,
  type NodeHost,
  nodeBundler,
  serveConnection,
  webSocketTransport,
} from "../../src/node/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";

const me = { kind: "person" as const, id: "me" };
const cleanups: Array<() => unknown> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

const until = async (cond: () => boolean | Promise<boolean>) => {
  for (let i = 0; i < 600; i++) {
    if (await cond()) return true;
    await new Promise((r) => setTimeout(r, 5));
  }
  return false;
};

async function served(): Promise<{ host: NodeHost; connection: EngineConnection }> {
  const dir = await mkdtemp(join(tmpdir(), "fsm-engine-conn-"));
  const host = await createNodeHost({ home: dir, actor: me, policy: singleUserPolicy(me) });
  cleanups.push(
    () => rm(dir, { recursive: true, force: true, maxRetries: 5 }),
    () => host.close(),
  );
  await host.publish((await buildLibrary(expenseLibrary(), { bundler: nodeBundler() })).bundles);
  await (await host.start("Expense", { runId: "r1" })).settle({ idle: 100 });
  const explorer = createExplorer({ api: host.api, engine: host.engine });
  const debuggerViews = createDebuggerViews(host.api);
  const server = new WebSocketServer({ port: 0 });
  await new Promise((resolve) => server.once("listening", resolve));
  server.on("connection", (socket) => {
    serveConnection(webSocketTransport(socket), {
      views: host.views,
      actor: me,
      explorer,
      debugger: debuggerViews,
      files: { openFile: host.history.openFile, uploadFile: host.engine.uploadFile },
    });
  });
  const { port } = server.address() as { port: number };
  const connection = webSocketConnection(`ws://127.0.0.1:${port}/connect`);
  cleanups.push(
    () => new Promise((resolve) => server.close(resolve)),
    () => {
      for (const client of server.clients) client.terminate();
    },
    () => explorer.close(),
    () => connection.close(),
  );
  return { host, connection };
}

describe("an engine connection over a WebSocket", { timeout: 20_000 }, () => {
  it("serves the explorer's surfaces on a port given at once", async () => {
    const { connection } = await served();
    const client = new ClientStub("page");
    client.connect(connection.explorer());
    const runs = () => (client.model("runs") as { runs?: Array<{ run: string }> }).runs ?? [];
    expect(await until(() => runs().some((r) => r.run === "r1"))).toBe(true);
  });

  it("serves a run's views and its file transfers on one port", async () => {
    const { connection } = await served();
    const port = connection.views("r1");
    const client = new ClientStub("run");
    client.connect(port);
    expect(await until(() => client.surfaceIds().some((id) => id.endsWith("/details")))).toBe(true);
    const files = fileTransfersClient(port);
    // A file the run does not have is refused with its code: the transfer round trip works.
    await expect(files.openFile("run:root/data/none.txt")).rejects.toMatchObject({
      code: expect.any(String),
    });
    files.close();
    port.close();
  });

  it("serves a debugger of a run; closing its port ends the debugger on the host", async () => {
    const { host, connection } = await served();
    const port = connection.debugger({ run: "r1" });
    const client = new ClientStub("debugger");
    client.connect(port);
    const context = () =>
      (client.model("toolbar") as { context?: { session?: string } }).context?.session;
    expect(await until(() => typeof context() === "string")).toBe(true);
    const session = context() as string;
    port.close();
    expect(
      await until(() =>
        host.api.session(me, session).then(
          () => false,
          () => true,
        ),
      ),
    ).toBe(true);
  });
});

describe("a connection to a host of one object per run (statewalker/statewalker-root#770)", () => {
  /** WebSockets that open and close as asked, recording their URLs. */
  function fakeSockets() {
    const opened: string[] = [];
    const closed: string[] = [];
    const socket = (url: string): BrowserWebSocketLike => {
      opened.push(url);
      const listeners: Record<string, Array<() => void>> = {};
      return {
        readyState: 0,
        send() {},
        close() {
          closed.push(url);
          for (const l of listeners.close ?? []) l();
        },
        addEventListener(type: string, listener: () => void) {
          listeners[type] = [...(listeners[type] ?? []), listener];
        },
      } as unknown as BrowserWebSocketLike;
    };
    return { opened, closed, socket };
  }

  it("opens one socket per run for its views and debugger, and closes it with its last port", () => {
    const { opened, closed, socket } = fakeSockets();
    const connection = webSocketConnection("ws://h/connect", socket, "ws://h/runs/{run}/connect");
    connection.explorer();
    const views = connection.views("r1");
    const debug = connection.debugger({ run: "r1" });
    connection.debugger({ process: "Expense" });
    expect(opened).toEqual(["ws://h/connect", "ws://h/runs/r1/connect"]);
    views.close();
    expect(closed).toEqual([]);
    debug.close();
    expect(closed).toEqual(["ws://h/runs/r1/connect"]);
    // The run's next port opens its socket again.
    connection.views("r1");
    expect(opened.at(-1)).toBe("ws://h/runs/r1/connect");
    connection.close();
    expect(closed).toContain("ws://h/connect");
  });
});
