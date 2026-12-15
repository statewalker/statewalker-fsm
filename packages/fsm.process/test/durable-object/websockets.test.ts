// The hibernating WebSockets' socket path (statewalker-fsm#180): what a socket's attachment keeps,
// and how a new object takes the socket over, over a fake socket on Node. The workerd suite runs
// the same path in the runtime (test/workerd/run-object.workerd.test.ts).
import { describe, expect, it } from "vitest";
import {
  type Channel,
  type ChannelRoute,
  hibernatingConnections,
} from "../../src/durable-object/index.ts";
import type { HibernatableWebSocketLike } from "../../src/durable-object/types.ts";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A socket whose attachment is kept the way the runtime keeps it (a structured clone). */
function fakeSocket(limit = 16 * 1024) {
  let attachment: unknown;
  const socket = {
    sent: [] as string[],
    closedWith: undefined as number | undefined,
    send(message: string) {
      socket.sent.push(message);
    },
    close(code?: number) {
      socket.closedWith = code;
    },
    serializeAttachment(value: unknown) {
      if (JSON.stringify(value).length > limit) throw new Error("too large");
      attachment = structuredClone(value);
    },
    deserializeAttachment: () => structuredClone(attachment),
    setAttachment(value: unknown) {
      attachment = value;
    },
  };
  return socket satisfies HibernatableWebSocketLike;
}

/** A server that records what each channel receives, and shows `s1` once its client says hello. */
function server() {
  const seen: Array<{ route: ChannelRoute; actor: unknown; data: unknown }> = [];
  const serve = (channel: Channel, route: ChannelRoute, actor: unknown) => {
    channel.addEventListener("message", ((event: { data: unknown }) => {
      seen.push({ route, actor, data: event.data });
      if (typeof event.data === "string" && event.data.includes('"hello"')) {
        channel.postMessage(
          JSON.stringify({ version: "v0.9", createSurface: { surfaceId: "s1", catalogId: "c" } }),
        );
      }
      if (event.data === "drop s1") {
        channel.postMessage(
          JSON.stringify({ version: "v0.9", deleteSurface: { surfaceId: "s1" } }),
        );
      }
    }) as never);
    return true;
  };
  return { seen, serve };
}

const open = (id: number, ch: string) => JSON.stringify({ type: "open", id, meta: { ch } });
const message = (id: number, payload: unknown) => JSON.stringify({ type: "message", id, payload });
const hello = (clientId: string, knownSurfaces: string[]) =>
  JSON.stringify({ hello: { clientId, knownSurfaces } });

describe("hibernating WebSockets", () => {
  it("keeps the actor, each open channel, the client's hello and the surfaces it was shown", async () => {
    const ws = fakeSocket();
    const { seen, serve } = server();
    const connections = hibernatingConnections(serve);
    connections.accept(ws, "alice");
    connections.message(ws, open(1, "a2ui:r1"));
    connections.message(ws, open(2, "api"));
    connections.message(ws, message(1, hello("c1", ["s0"])));
    await tick();
    expect(seen.map((s) => [s.route, s.actor])).toEqual([[{ type: "a2ui", run: "r1" }, "alice"]]);
    expect(ws.deserializeAttachment()).toEqual({
      v: 1,
      actor: "alice",
      channels: [
        { id: 1, ch: "a2ui:r1", clientId: "c1", shown: ["s0", "s1"] },
        { id: 2, ch: "api" },
      ],
    });

    connections.message(ws, message(1, "drop s1"));
    connections.message(ws, JSON.stringify({ type: "close", id: 2 }));
    await tick();
    expect(ws.deserializeAttachment()).toEqual({
      v: 1,
      actor: "alice",
      channels: [{ id: 1, ch: "a2ui:r1", clientId: "c1", shown: ["s0"] }],
    });
  });

  it("a new object takes a socket over: it reopens its channels and replays the client's hello", async () => {
    const ws = fakeSocket();
    const first = server();
    const before = hibernatingConnections(first.serve);
    before.accept(ws, "alice");
    before.message(ws, open(1, "a2ui:r1"));
    before.message(ws, message(1, hello("c1", [])));
    await tick();

    const second = server();
    const after = hibernatingConnections(second.serve);
    after.resume([ws]);
    await tick();
    expect(second.seen).toEqual([
      { route: { type: "a2ui", run: "r1" }, actor: "alice", data: hello("c1", ["s1"]) },
    ]);
    expect(ws.closedWith).toBeUndefined();
    expect(ws.deserializeAttachment()).toEqual({
      v: 1,
      actor: "alice",
      channels: [{ id: 1, ch: "a2ui:r1", clientId: "c1", shown: ["s1"] }],
    });
  });

  it("closes a socket whose attachment it cannot read, or that did not fit (1012)", () => {
    for (const attachment of [undefined, { v: 0 }, { v: 2, actor: "a", channels: [] }, { v: 1 }]) {
      const ws = fakeSocket();
      ws.setAttachment(attachment);
      hibernatingConnections(server().serve).resume([ws]);
      expect(ws.closedWith, JSON.stringify(attachment)).toBe(1012);
    }
    const tooLarge = fakeSocket(10);
    hibernatingConnections(server().serve).accept(tooLarge, "alice");
    hibernatingConnections(server().serve).resume([tooLarge]);
    expect(tooLarge.closedWith).toBe(1012);
  });
});

describe("the socket path's frames (statewalker-fsm#180)", () => {
  it("websockets.ts builds and parses no frame or attachment by hand: it goes through their owners", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync(
      new URL("../../src/durable-object/websockets.ts", import.meta.url),
      "utf8",
    )
      .split("\n")
      .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
      .join("\n");
    expect(source).not.toMatch(/\bJSON\s*\.\s*(parse|stringify)\b/);
    expect(source).not.toMatch(/\btype\s*(:|===)\s*"/);
    expect(source).not.toMatch(/\b(hello|knownSurfaces|createSurface|deleteSurface)\b/);
    expect(source).not.toMatch(/\b(de)?serializeAttachment\s*\(/);
    expect(source).not.toMatch(/\bv:\s*\d/);
  });
});
