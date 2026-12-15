// The `cellb` runtime's process (test/cellb.ts, statewalker/statewalker-root#777): CellB in plain
// Node, as Miniflare runs workerd in a process of its own, out of Vitest's module runner. Two
// commands, each with one JSON argument; `entry` is the module of CellB's Node entry
// (`@statewalker/cellb/node`, a path or a URL):
//
//   build { entry, project, out }   `cellb build`s the project folder (the apps' workerd host as
//                                   `wrangler.json` and `worker.js`) into `out`, then ends
//   serve { entry, project, data, port, closeGraceMs }
//                                   runs a built project over HTTP, WebSocket upgrades included,
//                                   prints `{"port":N}` once it listens, and closes on SIGTERM;
//                                   a `restart` line on its standard input closes the project
//                                   and loads it again from its data (its connections end, as
//                                   in a workerd restart), then prints `{"restarted":true}`;
//                                   its standard input closed (the test process ended, however
//                                   it ended) closes it as SIGTERM does, and removes `data`,
//                                   which no one else will
import { rmSync } from "node:fs";
import { createServer } from "node:http";
import { isAbsolute } from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { WebSocketServer } from "ws";

const [command, json] = process.argv.slice(2);
const options = JSON.parse(json);
const entry = isAbsolute(options.entry) ? pathToFileURL(options.entry).href : options.entry;
const { buildProject, loadProject } = await import(entry);

if (command === "build") {
  await buildProject(options.project, options.out);
  process.exit(0);
}
if (command !== "serve") throw new Error(`cellb-host: unknown command ${command}`);

/** Loads the project from its data: at start, and again on each restart. */
async function load() {
  const loaded = await loadProject(options.project, {
    data: options.data,
    closeGraceMs: options.closeGraceMs,
  });
  if (loaded.unsupported.length) {
    process.stderr.write(`cellb: not supported: ${loaded.unsupported.join(", ")}\n`);
  }
  return loaded;
}
/** The running project; while it restarts, requests wait for the new one. */
let running = load();
await running;
const project = { fetch: async (request) => (await running).fetch(request) };

/** The request `req` asks for, as the Worker sees it. */
function requestOf(req, body) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headers.set(name, value);
    else if (Array.isArray(value)) for (const v of value) headers.append(name, v);
  }
  return new Request(`http://${req.headers.host ?? "localhost"}${req.url ?? "/"}`, {
    method: req.method,
    headers,
    body,
  });
}

const server = createServer(async (req, res) => {
  try {
    const hasBody = req.method !== "GET" && req.method !== "HEAD";
    const chunks = [];
    if (hasBody) for await (const chunk of req) chunks.push(chunk);
    const response = await project.fetch(
      requestOf(req, hasBody ? Buffer.concat(chunks) : undefined),
    );
    const headers = {};
    response.headers.forEach((value, name) => {
      if (name !== "content-length" && name !== "transfer-encoding") headers[name] = value;
    });
    res.writeHead(response.status, headers);
    if (response.body) for await (const chunk of response.body) res.write(chunk);
    res.end();
  } catch (error) {
    if (!res.headersSent) res.writeHead(500, { "content-type": "text/plain" });
    res.end(String(error?.message ?? error));
  }
});

/** A close code a WebSocket may send on (1005 and 1006 are reserved for "none" and "abnormal"). */
const sendable = (code) =>
  code >= 1000 && code < 5000 && code !== 1005 && code !== 1006 ? code : 1000;

// A WebSocket upgrade is the Worker's 101 with `webSocket`: the client end of a WebSocketPair,
// joined to the Node client's socket here.
const sockets = new WebSocketServer({ noServer: true });
server.on("upgrade", async (req, socket, head) => {
  const refuse = (status, text) =>
    socket.end(
      `HTTP/1.1 ${status} Refused\r\ncontent-length: ${Buffer.byteLength(text)}\r\nconnection: close\r\n\r\n${text}`,
    );
  let response;
  try {
    response = await project.fetch(requestOf(req));
  } catch (error) {
    return refuse(500, String(error?.message ?? error));
  }
  if (response.status !== 101 || !response.webSocket) {
    return refuse(response.status, await response.text());
  }
  const cell = response.webSocket;
  cell.accept();
  sockets.handleUpgrade(req, socket, head, (client) => {
    client.on("message", (data, isBinary) =>
      cell.send(isBinary ? new Uint8Array(data).buffer : data.toString()),
    );
    cell.addEventListener("message", (event) =>
      client.send(event.data instanceof ArrayBuffer ? Buffer.from(event.data) : event.data),
    );
    client.on("close", (code, reason) => {
      try {
        cell.close(sendable(code), reason.toString());
      } catch {}
    });
    cell.addEventListener("close", (event) => {
      try {
        client.close(sendable(event.code), event.reason);
      } catch {}
    });
  });
});

await new Promise((resolve) => server.listen(options.port, "127.0.0.1", resolve));
process.stdout.write(`${JSON.stringify({ port: server.address().port })}\n`);

const commands = createInterface({ input: process.stdin });
commands.on("line", async (line) => {
  if (line.trim() !== "restart") return;
  const previous = running;
  running = (async () => {
    for (const client of sockets.clients) client.terminate();
    await (await previous).close();
    return load();
  })();
  await running;
  process.stdout.write(`${JSON.stringify({ restarted: true })}\n`);
});

/** Closes the project and ends the process, once; `orphaned`: its data removed too. */
let closing = false;
const shutdown = async (orphaned) => {
  if (closing) return;
  closing = true;
  for (const client of sockets.clients) client.terminate();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await (await running).close();
  if (orphaned) rmSync(options.data, { recursive: true, force: true, maxRetries: 5 });
  process.exit(0);
};
process.once("SIGTERM", () => shutdown(false));
// A spare process outlives no test process, nor do its data: a test process ended by a signal
// (as Vitest ends its workers) runs no exit hook of its own.
commands.once("close", () => shutdown(true));
