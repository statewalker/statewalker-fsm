// A hibernating socket's attachment (statewalker-fsm#180): a stored format, read and written only
// through durable-object/attachment.ts.
import { describe, expect, it } from "vitest";
import {
  ATTACHMENT_VERSION,
  decodeAttachment,
  encodeAttachment,
  newAttachment,
  readAttachment,
  writeAttachment,
} from "../../src/durable-object/attachment.ts";

const socket = (limit = Number.POSITIVE_INFINITY) => {
  let kept: unknown;
  return {
    serializeAttachment(value: unknown) {
      if (JSON.stringify(value).length > limit) throw new Error("too large");
      kept = structuredClone(value);
    },
    deserializeAttachment: () => kept,
    kept: () => kept,
  };
};

describe("a socket's attachment", () => {
  it("is the actor and the open channels, at the layout's version", () => {
    const attachment = newAttachment("alice");
    expect(attachment).toEqual({ v: ATTACHMENT_VERSION, actor: "alice", channels: [] });
    attachment.channels.push({ id: 1, ch: "a2ui:r1", clientId: "c1", shown: ["s1"] });
    expect(encodeAttachment(attachment)).toEqual({
      v: 1,
      actor: "alice",
      channels: [{ id: 1, ch: "a2ui:r1", clientId: "c1", shown: ["s1"] }],
    });
    expect(decodeAttachment(encodeAttachment(attachment))).toEqual(attachment);
  });

  it("decodes nothing of another version, or whose channels are not records", () => {
    for (const value of [
      undefined,
      null,
      "x",
      { v: 0 },
      { v: 2, actor: "a", channels: [] },
      { v: 1, actor: "a" },
      { v: 1, actor: "a", channels: [{ id: "1", ch: "api" }] },
      { v: 1, actor: "a", channels: [{ id: 1 }] },
      { v: 1, actor: "a", channels: [{ id: 1, ch: "api", shown: "s1" }] },
    ]) {
      expect(decodeAttachment(value), JSON.stringify(value)).toBeUndefined();
    }
  });

  it("writes to the socket and reads back; one that does not fit is kept as unresumable", () => {
    const ws = socket();
    const attachment = newAttachment({ id: "alice" });
    writeAttachment(ws, attachment);
    expect(readAttachment(ws)).toEqual(attachment);

    const small = socket(10);
    writeAttachment(small, attachment);
    expect(small.kept()).toBeDefined();
    expect(readAttachment(small)).toBeUndefined();

    const broken = {
      serializeAttachment() {},
      deserializeAttachment: () => {
        throw new Error("x");
      },
    };
    expect(readAttachment(broken)).toBeUndefined();
  });
});
