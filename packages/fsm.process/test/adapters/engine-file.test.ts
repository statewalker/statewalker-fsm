// Where a page finds its engine (statewalker/statewalker-root#768): `?engine=` on its address, else
// the `engine.json` a host serves beside it, else the page's own Worker.
import { describe, expect, it } from "vitest";
import {
  ENGINE_FILE,
  encodeEngineFile,
  locateEngine,
  readEngineFile,
} from "../../src/adapters/wire/index.ts";

const fetchOf =
  (files: Record<string, string>) =>
  async (url: string | URL): Promise<Response> => {
    const text = files[String(url)];
    return text === undefined ? new Response("", { status: 404 }) : new Response(text);
  };

describe("the engine file", () => {
  it("is engine.json, versioned, naming where to connect; anything else reads as none", () => {
    expect(ENGINE_FILE).toBe("engine.json");
    const text = encodeEngineFile({ connect: "/connect" });
    expect(JSON.parse(text)).toEqual({ format: 1, connect: "/connect" });
    expect(readEngineFile(text)).toEqual({ connect: "/connect" });
    for (const bad of ["", "{", "[]", '{"format":2,"connect":"/c"}', '{"format":1}']) {
      expect(readEngineFile(bad)).toBeUndefined();
    }
  });
});

describe("locating the engine", () => {
  it("connects where engine.json says, as a WebSocket of the page's scheme", async () => {
    const files = {
      "https://h.example/app/engine.json": encodeEngineFile({ connect: "/connect" }),
    };
    expect(await locateEngine("https://h.example/app/", fetchOf(files))).toEqual({
      kind: "websocket",
      url: "wss://h.example/connect",
    });
    const plain = { "http://localhost:5/engine.json": encodeEngineFile({ connect: "ws" }) };
    expect(await locateEngine("http://localhost:5/#run=r1", fetchOf(plain))).toEqual({
      kind: "websocket",
      url: "ws://localhost:5/ws",
    });
  });

  it("prefers ?engine= on the page's address", async () => {
    const files = { "http://a/engine.json": encodeEngineFile({ connect: "/connect" }) };
    expect(await locateEngine("http://a/?engine=ws://b:9/x", fetchOf(files))).toEqual({
      kind: "websocket",
      url: "ws://b:9/x",
    });
  });

  it("runs the page's own Worker when there is no engine file, or it cannot be read", async () => {
    expect(await locateEngine("http://a/", fetchOf({}))).toEqual({ kind: "worker" });
    expect(await locateEngine("http://a/", fetchOf({ "http://a/engine.json": "<html>" }))).toEqual({
      kind: "worker",
    });
    const failing = async () => {
      throw new TypeError("offline");
    };
    expect(await locateEngine("http://a/", failing)).toEqual({ kind: "worker" });
  });
});

describe("the engine file of a host of one object per run (statewalker/statewalker-root#770)", () => {
  it("names where a run's own socket is, resolved as the connection's", async () => {
    const text = encodeEngineFile({ connect: "connect", runs: "runs/{run}/connect" });
    expect(readEngineFile(text)).toEqual({ connect: "connect", runs: "runs/{run}/connect" });
    expect(readEngineFile(JSON.stringify({ format: 1, connect: "c", runs: "no-run" }))).toBe(
      undefined,
    );
    const files = { "https://h.example/app/engine.json": text };
    const fetchFile = async (url: string | URL) =>
      new Response(files[String(url) as keyof typeof files] ?? "", {
        status: String(url) in files ? 200 : 404,
      });
    expect(await locateEngine("https://h.example/app/", fetchFile)).toEqual({
      kind: "websocket",
      url: "wss://h.example/app/connect",
      runs: "wss://h.example/app/runs/{run}/connect",
    });
  });
});
