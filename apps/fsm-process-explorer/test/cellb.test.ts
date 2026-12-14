// The cellb runtime's process (test/cellb.ts), where CellB is (statewalker/statewalker-root#777);
// skipped elsewhere, as this repository's CI is.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { buildCellbProject, type CellbProcess, cellbEntry, startCellb } from "./cellb.ts";

const entry = cellbEntry();
/** A host Worker binding what the apps' host binds: "host" to a request, a socket to an upgrade. */
const HOST = `export class FsmEngine { fetch() { return new Response("engine"); } }
export default {
  fetch(request) {
    if (request.headers.get("upgrade") !== "websocket") return new Response("host");
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    return new Response(null, { status: 101, webSocket: client });
  },
};`;

let folders: string[] = [];
let cellb: CellbProcess | undefined;
afterEach(async () => {
  await cellb?.close();
  for (const dir of folders) await rm(dir, { recursive: true, force: true });
  folders = [];
});

const folder = async () => {
  const dir = await mkdtemp(join(tmpdir(), "fsm-cellb-test-"));
  folders.push(dir);
  return dir;
};

describe.skipIf(!entry)("the cellb runtime's process", () => {
  it("serves after two restarts in flight, a connection opened then left open", async () => {
    const project = await buildCellbProject(entry as string, await folder(), HOST);
    cellb = await startCellb({ entry: entry as string, project, data: await folder(), port: 0 });
    const order: number[] = [];
    await Promise.all([
      cellb.restart().then(() => order.push(1)),
      cellb.restart().then(() => order.push(2)),
    ]);
    expect(order).toEqual([1, 2]);
    expect(await (await fetch(`http://127.0.0.1:${cellb.port}/`)).text()).toBe("host");
    // A connection opened once both resolved is not ended by a restart still under way.
    const socket = new WebSocket(`ws://127.0.0.1:${cellb.port}/connect`);
    await new Promise((resolve, reject) => {
      socket.once("open", resolve);
      socket.once("error", reject);
    });
    let closed = false;
    socket.once("close", () => {
      closed = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(closed).toBe(false);
    socket.close();
  });
});
