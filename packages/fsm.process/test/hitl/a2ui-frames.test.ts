// The A2UI frames the engine reads or writes outside the view objects' server and client
// (statewalker-fsm#180): built and read only through hitl/a2ui-frames.ts.
import { describe, expect, it } from "vitest";
import {
  decodeFrame,
  encodeHello,
  helloOf,
  surfaceChangeOf,
  withHelloClient,
} from "../../src/hitl/index.ts";

describe("A2UI frames", () => {
  it("encodes a client's hello as text, and reads its client and known surfaces back", () => {
    const text = encodeHello("c1", ["s1", "s2"]);
    expect(JSON.parse(text)).toEqual({ hello: { clientId: "c1", knownSurfaces: ["s1", "s2"] } });
    expect(helloOf(decodeFrame(text))).toEqual({ clientId: "c1", surfaces: ["s1", "s2"] });
  });

  it("reads a hello as text or as an object; drops surfaces that are not ids", () => {
    const frame = {
      hello: { clientId: "c1", knownSurfaces: ["s1", 2, null], supportedCatalogIds: [] },
    };
    expect(helloOf(decodeFrame(frame))).toEqual({ clientId: "c1", surfaces: ["s1"] });
    expect(helloOf(decodeFrame({ hello: { clientId: "c1" } }))).toEqual({
      clientId: "c1",
      surfaces: [],
    });
    for (const other of [
      undefined,
      "{",
      "1",
      { hello: {} },
      { hello: { clientId: 3 } },
      { action: {} },
    ]) {
      expect(helloOf(decodeFrame(other)), JSON.stringify(other)).toBeUndefined();
    }
  });

  it("tells the surface a server frame creates or deletes", () => {
    const created = { version: "v0.9", createSurface: { surfaceId: "s1", catalogId: "c" } };
    expect(surfaceChangeOf(decodeFrame(JSON.stringify(created)))).toEqual({ created: "s1" });
    expect(surfaceChangeOf(decodeFrame({ deleteSurface: { surfaceId: "s1" } }))).toEqual({
      deleted: "s1",
    });
    expect(surfaceChangeOf(decodeFrame({ updateComponents: { surfaceId: "s1" } }))).toEqual({});
    expect(surfaceChangeOf(undefined)).toEqual({});
  });

  it("names a hello's client, keeping the frame's form (text or object) and its other fields", () => {
    const text = JSON.stringify({ hello: { clientId: "mine", knownSurfaces: ["s1"] } });
    expect(JSON.parse(withHelloClient(text, "server") as string)).toEqual({
      hello: { clientId: "server", knownSurfaces: ["s1"] },
    });
    expect(withHelloClient({ hello: { clientId: "mine" }, x: 1 }, "server")).toEqual({
      hello: { clientId: "server" },
      x: 1,
    });
    for (const other of ["{", '{"action":{}}', 5]) {
      expect(withHelloClient(other, "server")).toBe(other);
    }
  });
});
