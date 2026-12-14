import { describe, expect, it } from "vitest";
import { onFrames, type Port, sendFrame } from "../../src/view-objects/index.ts";

// The wire's frames are JSON text: sendFrame encodes, onFrames decodes (wire/port.ts, the one
// module that owns the encoding).
function loopback(): Port {
  const listeners = new Set<(event: { data: unknown }) => void>();
  return {
    postMessage: (data) => {
      for (const l of listeners) l({ data });
    },
    addEventListener: (_type, l) => listeners.add(l),
    removeEventListener: (_type, l) => listeners.delete(l),
  };
}

describe("port frames", () => {
  it("sends a frame as JSON text that onFrames reads back", () => {
    const port = loopback();
    const sent: string[] = [];
    const posted = port.postMessage;
    port.postMessage = (data) => {
      sent.push(data);
      posted(data);
    };
    const got: unknown[] = [];
    const off = onFrames(port, (f) => got.push(f));
    sendFrame(port, { hello: { clientId: "a" } });
    expect(sent).toEqual(['{"hello":{"clientId":"a"}}']);
    expect(got).toEqual([{ hello: { clientId: "a" } }]);
    off();
    sendFrame(port, { x: 1 });
    expect(got).toHaveLength(1);
  });

  it("drops text that is not JSON, and passes a structured frame through", () => {
    const port = loopback();
    const got: unknown[] = [];
    onFrames(port, (f) => got.push(f));
    port.postMessage("not json");
    (port.postMessage as (d: unknown) => void)({ structured: true });
    expect(got).toEqual([{ structured: true }]);
  });
});

describe("frame text", () => {
  it("frameText and parseFrameText are each other's inverse; text that is not JSON is undefined", async () => {
    const { frameText, parseFrameText } = await import("../../src/view-objects/index.ts");
    const frame = { hello: { clientId: "a", knownSurfaces: ["s"] } };
    expect(frameText(frame)).toBe('{"hello":{"clientId":"a","knownSurfaces":["s"]}}');
    expect(parseFrameText(frameText(frame))).toEqual(frame);
    expect(parseFrameText("not json")).toBeUndefined();
  });
});
