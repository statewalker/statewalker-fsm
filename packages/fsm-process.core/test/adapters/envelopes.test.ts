// The mux envelopes a connection's text transport carries (statewalker-fsm#180): built and read
// only through adapters/wire/channels.ts.
import { describe, expect, it } from "vitest";
import {
  channelMeta,
  closedChannelOf,
  decodeEnvelope,
  encodeEnvelope,
  jsonCodec,
  messageEnvelope,
  openEnvelope,
  openedChannelOf,
} from "../../src/adapters/wire/index.ts";

describe("mux envelopes", () => {
  it("builds the envelope that opens a channel by its name, and one that carries a message", () => {
    expect(openEnvelope(3, "a2ui:r1")).toEqual({
      type: "open",
      id: 3,
      meta: channelMeta("a2ui:r1"),
    });
    expect(messageEnvelope(3, "text")).toEqual({ type: "message", id: 3, payload: "text" });
  });

  it("encodes as the JSON text the codec posts, and decodes it back", () => {
    const posted: string[] = [];
    const envelope = openEnvelope(1, "api");
    jsonCodec.post({ postMessage: (data: string) => posted.push(data) } as never, envelope);
    expect(encodeEnvelope(envelope)).toBe(posted[0]);
    expect(decodeEnvelope(encodeEnvelope(envelope))).toEqual(envelope);
  });

  it("reads text that is not an envelope as nothing", () => {
    for (const text of ["", "{", "null", "1", '"open"', "[]"]) {
      expect(decodeEnvelope(text), text).toBeUndefined();
    }
  });

  it("tells the channel an envelope opens (its mux id and name) or closes", () => {
    expect(openedChannelOf(openEnvelope(2, "api"))).toEqual({ id: 2, name: "api" });
    expect(openedChannelOf({ type: "open", id: 2 })).toEqual({ id: 2, name: undefined });
    expect(openedChannelOf(messageEnvelope(2, "x"))).toBeUndefined();
    expect(closedChannelOf({ type: "close", id: 2 })).toBe(2);
    expect(closedChannelOf(openEnvelope(2, "api"))).toBeUndefined();
    expect(openedChannelOf(undefined)).toBeUndefined();
    expect(closedChannelOf(undefined)).toBeUndefined();
  });

  it("carries bytes in a payload as base64, and reads them back as bytes", () => {
    const bytes = new Uint8Array([0, 1, 254, 255]);
    const text = encodeEnvelope(messageEnvelope(3, { chunk: bytes, n: 1 }));
    expect(text).toContain('"$bytes":"AAH+/w=="');
    const back = decodeEnvelope(text) as { payload: { chunk: Uint8Array; n: number } };
    expect(back.payload.chunk).toEqual(bytes);
    expect(back.payload.n).toBe(1);
  });
});
