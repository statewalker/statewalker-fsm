// The Node engine server (statewalker/statewalker-root#768): an app's static files, the engine
// file telling the page where its engine is, and the engine's channels on a WebSocket.
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { WebSocket, WebSocketServer } from "ws";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import { buildLibrary, connectEngine, locateEngine, singleUserPolicy } from "../../src/index.ts";
import { createNodeHost, nodeBundler, serveEngine } from "../../src/node/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";

const me = { kind: "person" as const, id: "me" };
const cleanups: Array<() => unknown> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function setup() {
  const home = await mkdtemp(join(tmpdir(), "fsm-server-"));
  const app = join(home, "app");
  await mkdir(join(app, "assets"), { recursive: true });
  await writeFile(join(app, "index.html"), "<!doctype html><title>app</title>");
  await writeFile(join(app, "assets", "main.js"), "export {};");
  await writeFile(join(home, "secret.txt"), "not served");
  const host = await createNodeHost({
    home: join(home, "engine"),
    actor: me,
    policy: singleUserPolicy(me),
  });
  await host.publish((await buildLibrary(expenseLibrary(), { bundler: nodeBundler() })).bundles);
  const server = await serveEngine({
    host,
    app,
    port: 0,
    webSockets: new WebSocketServer({ noServer: true }),
  });
  cleanups.push(
    () => rm(home, { recursive: true, force: true, maxRetries: 5 }),
    () => host.close(),
    () => server.close(),
  );
  return { host, server };
}

describe("the Node engine server", { timeout: 20_000 }, () => {
  it("serves the app's files with their types, and nothing outside the app", async () => {
    const { server } = await setup();
    const index = await fetch(server.url);
    expect(index.headers.get("content-type")).toMatch(/text\/html/);
    expect(await index.text()).toContain("<title>app</title>");
    const script = await fetch(new URL("assets/main.js", server.url));
    expect(script.headers.get("content-type")).toMatch(/javascript/);
    expect((await fetch(new URL("missing.js", server.url))).status).toBe(404);
    expect((await fetch(new URL("..%2Fsecret.txt", server.url))).status).toBe(404);
    expect((await fetch(new URL("assets/..%2F..%2Fsecret.txt", server.url))).status).toBe(404);
  });

  it("tells the page its engine is on the server, and serves the engine there", async () => {
    const { host, server } = await setup();
    const location = await locateEngine(server.url);
    expect(location).toEqual({
      kind: "websocket",
      url: new URL("connect", server.url).href.replace(/^http/, "ws"),
    });
    const connection = connectEngine(location, () => {
      throw new Error("no Worker on a host");
    });
    cleanups.push(() => connection.close());
    const client = new ClientStub("page");
    client.connect(connection.explorer());
    const processes = () =>
      ((client.model("library") as { processes?: Array<{ name: string }> }).processes ?? []).map(
        (p) => p.name,
      );
    for (let i = 0; i < 400 && !processes().length; i++) await new Promise((r) => setTimeout(r, 5));
    expect(processes()).toEqual(["Expense"]);
    // a run started over the API is the host's, and its debugger is served too
    await (await host.start("Expense", { runId: "r1" })).settle({ idle: 50 });
    const debuggerClient = new ClientStub("debugger");
    debuggerClient.connect(connection.debugger({ run: "r1" }));
    const run = () =>
      (debuggerClient.model("toolbar") as { context?: { run?: string } }).context?.run;
    for (let i = 0; i < 400 && !run(); i++) await new Promise((r) => setTimeout(r, 5));
    expect(run()).toBe("r1");
  });

  it("refuses a WebSocket from another site's page, or to another host name", async () => {
    const { server } = await setup();
    const connectUrl = new URL("connect", server.url).href.replace(/^http/, "ws");
    /** Whether a WebSocket with these headers opens: true, or the refusal. */
    const opens = (headers: Record<string, string>) =>
      new Promise<boolean>((resolve) => {
        const socket = new WebSocket(connectUrl, { headers });
        socket.once("open", () => {
          socket.terminate();
          resolve(true);
        });
        socket.once("error", () => resolve(false));
      });
    const own = new URL(server.url).origin;
    expect(await opens({ origin: own })).toBe(true);
    expect(await opens({ origin: own.replace("127.0.0.1", "localhost") })).toBe(true);
    // a program that is not a browser sends no Origin
    expect(await opens({})).toBe(true);
    // a page of another site, in the same browser
    expect(await opens({ origin: "http://evil.example" })).toBe(false);
    expect(await opens({ origin: "null" })).toBe(false);
    // DNS rebinding: the page's own origin, under another name
    const port = new URL(server.url).port;
    expect(
      await opens({ origin: `http://evil.example:${port}`, host: `evil.example:${port}` }),
    ).toBe(false);
    expect(await opens({ host: `evil.example:${port}` })).toBe(false);
  });
});
