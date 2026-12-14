// The channel rules both connectors share: names, the JSON envelope codec, buffered channels, and
// the routing of each port the peer opens (statewalker/statewalker-fsm#108).
import { getPortCloseSignal, multiplexPort } from "@statewalker/webrun-rpc";
import { describe, expect, it } from "vitest";
import {
  type Channel,
  type ChannelRoute,
  channelMeta,
  channelName,
  channelNameOf,
  jsonCodec,
  parseChannel,
  serveChannels,
  serveViewsChannel,
} from "../../src/adapters/wire/index.ts";

const tick = () => new Promise((r) => setTimeout(r, 10));

/** Two ends of a text transport (what a WebSocket or stdio carries). */
function textPipe() {
  type Listener = (event: { data: unknown }) => void;
  const end = (peer: () => Set<Listener>) => {
    const listeners = new Set<Listener>();
    return {
      listeners,
      postMessage(data: unknown) {
        if (typeof data !== "string") throw new Error("text frames only");
        queueMicrotask(() => {
          for (const l of [...peer()]) l({ data });
        });
      },
      addEventListener(_type: string, l: Listener) {
        listeners.add(l);
      },
      removeEventListener(_type: string, l: Listener) {
        listeners.delete(l);
      },
    };
  };
  const a: ReturnType<typeof end> = end(() => b.listeners);
  const b: ReturnType<typeof end> = end(() => a.listeners);
  return [a, b] as const;
}

describe("channel names", () => {
  it("names the A2UI channel of a run and the engine API channel", () => {
    expect(channelName({ type: "a2ui", run: "r1" })).toBe("a2ui:r1");
    expect(channelName({ type: "api" })).toBe("api");
  });

  it("names the explorer's channel and a debugger's of a run or a process definition", () => {
    expect(channelName({ type: "explorer" })).toBe("explorer");
    expect(channelName({ type: "debugger", target: { run: "r1" } })).toBe("debugger:run:r1");
    expect(channelName({ type: "debugger", target: { process: "Steps" } })).toBe(
      "debugger:process:Steps",
    );
  });

  it("parses the names it gives, and nothing else", () => {
    const routes: ChannelRoute[] = [
      { type: "a2ui", run: "r1" },
      { type: "api" },
      { type: "explorer" },
      { type: "debugger", target: { run: "r1" } },
      { type: "debugger", target: { process: "Steps" } },
    ];
    for (const route of routes) expect(parseChannel(channelName(route))).toEqual(route);
    const refused = ["a2ui:", "apis", "other", "", 1, undefined, null, "explorers"];
    refused.push("debugger:", "debugger:run:", "debugger:process:", "debugger:other:x");
    for (const name of refused) expect(parseChannel(name)).toBeUndefined();
  });
});

describe("channel meta", () => {
  it("opens a channel with its name as meta, and reads the name back", () => {
    expect(channelMeta("a2ui:r1")).toEqual({ ch: "a2ui:r1" });
    expect(channelNameOf(channelMeta("api"))).toBe("api");
    for (const meta of [undefined, null, "api", { ch: 1 }, { other: "api" }]) {
      expect(channelNameOf(meta)).toBeUndefined();
    }
  });
});

describe("jsonCodec", () => {
  it("posts envelopes as JSON text and reads them back; other frames read as nothing", () => {
    const sent: unknown[] = [];
    jsonCodec.post(
      { postMessage: (d: unknown) => sent.push(d) } as never,
      {
        type: "open",
        id: 1,
      } as never,
    );
    expect(sent).toEqual(['{"type":"open","id":1}']);
    expect(jsonCodec.read({ data: '{"type":"open","id":1}' } as never)).toEqual({
      type: "open",
      id: 1,
    });
    expect(jsonCodec.read({ data: "not json" } as never)).toBeUndefined();
    expect(jsonCodec.read({ data: { type: "open" } } as never)).toBeUndefined();
  });
});

describe("serveChannels", () => {
  it("routes each channel the peer opens by its name; unknown names are refused", async () => {
    const [server, client] = textPipe();
    const served: ChannelRoute[] = [];
    const channels: Channel[] = [];
    multiplexPort(server as never, {
      codec: jsonCodec,
      side: "responder",
      onPort: serveChannels((channel, route) => {
        if (route.type === "a2ui" && route.run !== "r1") return false;
        served.push(route);
        channels.push(channel);
        return true;
      }),
    });
    const mux = multiplexPort(client as never, { codec: jsonCodec, side: "initiator" });

    const a2ui = await mux.openPort({ ch: "a2ui:r1" });
    const api = await mux.openPort({ ch: "api" });
    const refused = [
      await mux.openPort({ ch: "a2ui:r2" }),
      await mux.openPort({ ch: "nothing" }),
      await mux.openPort({ other: 1 }),
    ];
    await tick();
    expect(served).toEqual([{ type: "a2ui", run: "r1" }, { type: "api" }]);
    expect(channels.every((c) => c.closeSignal && !c.closeSignal.aborted)).toBe(true);
    expect(a2ui).toBeDefined();
    expect(api).toBeDefined();
    for (const port of refused) expect(getPortCloseSignal(port)?.aborted).toBe(true);
  });

  it("holds a channel's frames until its first listener", async () => {
    const [server, client] = textPipe();
    let channel: Channel | undefined;
    multiplexPort(server as never, {
      codec: jsonCodec,
      side: "responder",
      onPort: serveChannels((c) => {
        channel = c;
        return true;
      }),
    });
    const mux = multiplexPort(client as never, { codec: jsonCodec, side: "initiator" });
    const port = await mux.openPort({ ch: "api" });
    port.postMessage("first");
    port.postMessage("second");
    await tick();
    const received: unknown[] = [];
    channel?.addEventListener("message", ((e: { data: unknown }) =>
      received.push(e.data)) as never);
    port.postMessage("third");
    await tick();
    expect(received).toEqual(["first", "second", "third"]);
  });
});

describe("a views channel", () => {
  it("closed before the run's views connected, disconnects them once they have", async () => {
    let connected!: () => void;
    let disconnected = 0;
    const views = {
      connect: () =>
        new Promise<() => void>((resolve) => {
          connected = () =>
            resolve(() => {
              disconnected++;
            });
        }),
      addressOf: () => undefined,
    } as unknown as Parameters<typeof serveViewsChannel>[0];
    const closed = new AbortController();
    const channel = {
      postMessage() {},
      addEventListener() {},
      removeEventListener() {},
      closeSignal: closed.signal,
    } as unknown as Channel;
    serveViewsChannel(views, "r1", { kind: "person", id: "me" }, channel);
    closed.abort();
    connected();
    await tick();
    expect(disconnected).toBe(1);
  });
});
