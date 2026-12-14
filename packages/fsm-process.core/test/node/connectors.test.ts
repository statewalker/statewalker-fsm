// The stdio and WebSocket connectors: one transport carries channels, each an A2UI profile
// connection to a run (`a2ui:<run>`) or the engine API (`api`).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import { WebSocket, WebSocketServer } from "ws";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import {
  buildLibrary,
  connectEngineApi,
  createDebuggerViews,
  createExplorer,
  serveEngineApi,
  singleUserPolicy,
} from "../../src/index.ts";
import {
  type Connection,
  connectChannels,
  createNodeHost,
  type NodeHost,
  nodeBundler,
  serveConnection,
  stdioTransport,
  type Transport,
  webSocketTransport,
} from "../../src/node/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";

const me = { kind: "person" as const, id: "me" };
const cleanups: Array<() => unknown> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function hostWithRun(): Promise<NodeHost> {
  const dir = await mkdtemp(join(tmpdir(), "fsm-conn-"));
  const host = await createNodeHost({ home: dir, actor: me, policy: singleUserPolicy(me) });
  cleanups.push(
    () => rm(dir, { recursive: true, force: true, maxRetries: 5 }),
    () => host.close(),
  );
  const built = await buildLibrary(expenseLibrary(), { bundler: nodeBundler() });
  await host.publish(built.bundles);
  await (await host.start("Expense", { runId: "r1" })).settle({ idle: 100 });
  return host;
}

/** Two stdio transports wired to each other, as a parent and the child it spawned. */
function stdioPair(): [Transport, Transport] {
  const up = new PassThrough();
  const down = new PassThrough();
  return [stdioTransport(up, down), stdioTransport(down, up)];
}

async function wsPair(): Promise<[Transport, Transport]> {
  const server = new WebSocketServer({ port: 0 });
  await new Promise((resolve) => server.once("listening", resolve));
  const accepted = new Promise<WebSocket>((resolve) => server.once("connection", resolve));
  const { port } = server.address() as { port: number };
  const socket = new WebSocket(`ws://127.0.0.1:${port}`);
  await new Promise((resolve) => socket.once("open", resolve));
  const serverSide = await accepted;
  cleanups.push(() => {
    for (const client of server.clients) client.terminate();
    socket.terminate();
    return new Promise((resolve) => server.close(resolve));
  });
  return [webSocketTransport(serverSide), webSocketTransport(socket)];
}

const until = async (cond: () => boolean) => {
  for (let i = 0; i < 400 && !cond(); i++) await new Promise((r) => setTimeout(r, 5));
  return cond();
};

for (const [name, pair] of [
  ["stdio", async () => stdioPair()],
  ["WebSocket", wsPair],
] as const) {
  describe(`${name} connector`, { timeout: 20_000 }, () => {
    it("serves a run's A2UI surfaces; an answer written over it is accepted", async () => {
      const host = await hostWithRun();
      const [serverSide, clientSide] = await pair();
      serveConnection(serverSide, { views: host.views, actor: me });
      const connection: Connection = connectChannels(clientSide);
      cleanups.push(() => connection.close());
      const client = new ClientStub("remote");
      client.connect(await connection.open("a2ui:r1"));
      expect(await until(() => client.surfaceIds().some((id) => id.endsWith("/details")))).toBe(
        true,
      );
      const id = client.surfaceIds().find((s) => s.endsWith("/details")) as string;
      const outcome = await client.write(id, "/answer", {
        action: "accept",
        value: { title: "Taxi", amount: 12 },
      });
      expect(outcome.accepted).toBe(true);
      const run = host.runs()[0];
      expect(await until(() => run.openRequests()[0]?.key === "ok")).toBe(true);
    });

    it("hands the api channel to the host's engine API, and refuses unknown channels", async () => {
      const host = await hostWithRun();
      const [serverSide, clientSide] = await pair();
      const received: unknown[] = [];
      serveConnection(serverSide, {
        views: host.views,
        actor: me,
        api: (port) => {
          port.addEventListener("message", (e) => {
            received.push(e.data);
            port.postMessage({ echo: e.data });
          });
        },
      });
      const connection = connectChannels(clientSide);
      cleanups.push(() => connection.close());
      const api = await connection.open("api");
      const replies: unknown[] = [];
      api.addEventListener("message", (e) => replies.push(e.data));
      api.postMessage("ping");
      expect(await until(() => replies.length === 1)).toBe(true);
      expect(received).toEqual(["ping"]);
      expect(replies).toEqual([{ echo: "ping" }]);
      const refused = await connection.open("nope");
      expect(await until(() => refused.closeSignal?.aborted === true)).toBe(true);
    });

    it("serves the host's engine API on the api channel, as the connection's actor", async () => {
      const host = await hostWithRun();
      const [serverSide, clientSide] = await pair();
      serveConnection(serverSide, {
        views: host.views,
        actor: me,
        api: (port) => serveEngineApi(port, host.api, me),
      });
      const connection = connectChannels(clientSide);
      cleanups.push(() => connection.close());
      const api = connectEngineApi(await connection.open("api"));
      expect((await api.processes()).map((p) => p.name)).toEqual(["Expense"]);
      expect((await api.run("r1")).live).toBe(true);
      const paused = await api.pause("r1");
      expect(paused.status).toBe("paused");
      expect((await api.continue("r1")).status).toBe("running");
      // A run started through the API is hosted: the host holds its lease.
      const started = await api.start({ process: "Expense", runId: "r2" });
      expect(started.owner).toEqual(me);
      expect(host.runs().map((r) => r.id)).toContain("r2");
      const page = await api.history("r2");
      expect(page.entries[0]?.type).toBe("start");
    });

    it("refuses the explorer and debugger channels when the connection serves neither", async () => {
      const host = await hostWithRun();
      const [serverSide, clientSide] = await pair();
      const toApi: unknown[] = [];
      serveConnection(serverSide, {
        views: host.views,
        actor: me,
        api: (port) => port.addEventListener("message", (e) => toApi.push(e.data)),
      });
      const connection = connectChannels(clientSide);
      cleanups.push(() => connection.close());
      for (const name of ["explorer", "debugger:run:r1", "debugger:process:Expense"]) {
        const refused = await connection.open(name);
        expect(await until(() => refused.closeSignal?.aborted === true), name).toBe(true);
      }
      expect(toApi).toEqual([]);
    });

    it("serves the explorer's surfaces on the explorer channel, as the connection's actor", async () => {
      const host = await hostWithRun();
      const explorer = createExplorer({ api: host.api, engine: host.engine });
      cleanups.push(() => explorer.close());
      const [serverSide, clientSide] = await pair();
      serveConnection(serverSide, { views: host.views, actor: me, explorer });
      const connection = connectChannels(clientSide);
      cleanups.push(() => connection.close());
      const client = new ClientStub("remote-explorer");
      client.connect(await connection.open("explorer"));
      const listed = () =>
        ((client.model("runs") as { runs?: Array<{ run: string }> }).runs ?? []).map((r) => r.run);
      expect(await until(() => listed().includes("r1"))).toBe(true);
      const processes = (client.model("library") as { processes?: Array<{ name: string }> })
        .processes;
      expect(processes?.map((p) => p.name)).toEqual(["Expense"]);
    });

    it("serves a debugger of a run on its channel; closing the channel detaches its session", async () => {
      const host = await hostWithRun();
      const [serverSide, clientSide] = await pair();
      serveConnection(serverSide, {
        views: host.views,
        actor: me,
        debugger: createDebuggerViews(host.api),
      });
      const connection = connectChannels(clientSide);
      cleanups.push(() => connection.close());
      const channel = await connection.open("debugger:run:r1");
      const client = new ClientStub("remote-debugger");
      client.connect(channel);
      const context = () =>
        (client.model("toolbar") as { context?: { session?: string; run?: string } }).context;
      expect(await until(() => typeof context()?.session === "string")).toBe(true);
      expect(context()?.run).toBe("r1");
      const session = context()?.session as string;
      const outcome = await client.run("toolbar", { name: "pause", context: {} as never });
      expect(outcome.accepted, JSON.stringify(outcome)).toBe(true);
      expect((await host.api.control(me, "r1")).status).toBe("paused");
      channel.close?.();
      let gone = false;
      for (let i = 0; i < 400 && !gone; i++) {
        gone = await host.api.session(me, session).then(
          () => false,
          () => true,
        );
        if (!gone) await new Promise((r) => setTimeout(r, 5));
      }
      expect(gone).toBe(true);
    });

    it("closes every channel when the transport closes", async () => {
      const host = await hostWithRun();
      const [serverSide, clientSide] = await pair();
      serveConnection(serverSide, { views: host.views, actor: me });
      const connection = connectChannels(clientSide);
      const channel = await connection.open("a2ui:r1");
      expect(channel.closeSignal?.aborted).toBe(false);
      serverSide.close();
      expect(await until(() => channel.closeSignal?.aborted === true)).toBe(true);
    });
  });
}

describe("stdioTransport", () => {
  it("reassembles frames split anywhere, multi-byte characters included", async () => {
    const input = new PassThrough();
    const transport = stdioTransport(input, new PassThrough());
    const got: unknown[] = [];
    transport.addEventListener("message", (e) => {
      got.push(e.data);
    });
    const bytes = Buffer.from('{"text":"naïve – ok"}\n{"n":2}\n', "utf8");
    for (const byte of bytes) input.write(Buffer.from([byte]));
    expect(await until(() => got.length === 2)).toBe(true);
    expect(got).toEqual(['{"text":"naïve – ok"}', '{"n":2}']);
  });

  it("closes when its input ends", async () => {
    const input = new PassThrough();
    const transport = stdioTransport(input, new PassThrough());
    input.end();
    expect(await until(() => transport.closeSignal.aborted)).toBe(true);
  });
});
