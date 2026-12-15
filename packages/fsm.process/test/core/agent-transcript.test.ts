// The transcript of an agent call that its asks split into turns (statewalker/statewalker-fsm#152):
// the owner module of the stored slice format, without the engine.
import { describe, expect, it } from "vitest";
import {
  type AskClosed,
  asksIn,
  decodeSlice,
  encodeSlice,
  joinSlices,
  pendingOf,
  sliceWriter,
  TRANSCRIPT_VERSION,
  toolReplay,
  transcriptUsage,
} from "../../src/core/index.ts";

const user = { kind: "person" as const, id: "ann" };
const ask = (id: string) => ({ tool: "ask", id, input: { message: `${id}?` } });

describe("agent transcript slices", () => {
  it("writes a turn's slice: its entries, the turn's end with its usage, the ask, the files", () => {
    const w = sliceWriter();
    w.add({ type: "text", text: "Thinking." });
    w.add({ type: "call", tool: "read_data", input: {}, output: { files: [] } });
    const slice = w.end(ask("agent-ask-1"), { inputTokens: 5 }, { "notes.txt": null });
    expect(slice).toEqual({
      version: TRANSCRIPT_VERSION,
      entries: [
        { type: "text", text: "Thinking." },
        { type: "call", tool: "read_data", input: {}, output: { files: [] } },
        { type: "turn", usage: { inputTokens: 5 } },
      ],
      pending: ask("agent-ask-1"),
      touched: { "notes.txt": null },
    });
    // Stored as plain JSON, read back the same.
    expect(decodeSlice(JSON.parse(JSON.stringify(encodeSlice(slice))))).toEqual(slice);
    expect(pendingOf(encodeSlice(slice))).toEqual(ask("agent-ask-1"));
  });

  it("leaves out an empty usage and no touched files", () => {
    const slice = sliceWriter().end(ask("agent-ask-1"), {}, {});
    expect(slice.entries).toEqual([{ type: "turn" }]);
    expect("touched" in slice).toBe(false);
  });

  it("refuses what is not a slice of its version", () => {
    const good = encodeSlice(sliceWriter().end(ask("agent-ask-1"), {}, {})) as object;
    for (const bad of [
      null,
      [],
      { ...good, version: 2 },
      { ...good, entries: "x" },
      { ...good, pending: undefined },
      { ...good, pending: { tool: "ask" } },
      { ...good, touched: [] },
    ]) {
      expect(() => decodeSlice(bad)).toThrow(/not an agent transcript slice of version 1/);
    }
    // No slice: the call's last turn waits on nothing.
    expect(pendingOf(undefined)).toBeUndefined();
  });

  it("joins the slices in order, each ask's answer (or why none) as its tool result", () => {
    const one = sliceWriter();
    one.add({ type: "text", text: "a" });
    const two = sliceWriter();
    two.add({ type: "text", text: "b" });
    const slices = [
      encodeSlice(one.end(ask("agent-ask-1"), { inputTokens: 5 }, { "x.txt": "old" })),
      encodeSlice(two.end(ask("agent-ask-2"), { inputTokens: 7 }, { "x.txt": "new", y: null })),
    ];
    const t = joinSlices(
      slices,
      (pending): AskClosed =>
        pending.id === "agent-ask-1"
          ? {
              answer: {
                action: "accept",
                value: { answer: "moon" },
                answeredBy: user,
                answeredAt: 1,
              },
            }
          : { error: "the request expired" },
    );
    expect(t.entries).toEqual([
      { type: "text", text: "a" },
      { type: "turn", usage: { inputTokens: 5 } },
      {
        type: "call",
        tool: "ask",
        input: { message: "agent-ask-1?" },
        output: { action: "accept", value: { answer: "moon" }, answeredBy: user },
      },
      { type: "text", text: "b" },
      { type: "turn", usage: { inputTokens: 7 } },
      {
        type: "call",
        tool: "ask",
        input: { message: "agent-ask-2?" },
        error: "the request expired",
      },
    ]);
    // A file's text before the call is the one of the turn that touched it first.
    expect(t.touched).toEqual({ "x.txt": "old", y: null });
    expect(asksIn(t)).toBe(2);
    expect(transcriptUsage(t)).toEqual({ inputTokens: 12 });
    expect(asksIn(undefined)).toBe(0);
  });

  it("serves the recorded tool results again in call order, then goes live", () => {
    const replay = toolReplay([
      { type: "text", text: "a" },
      { type: "call", tool: "read_data", input: {}, output: { n: 1 } },
      { type: "call", tool: "ask", input: {}, error: "declined" },
    ]);
    expect(replay.replaying).toBe(true);
    expect(replay.next("read_data")).toEqual({ output: { n: 1 } });
    expect(replay.next("ask")).toEqual({ error: "declined" });
    expect(replay.replaying).toBe(false);
    expect(replay.next("ask")).toBeUndefined();
  });

  it("names a call that diverged from its transcript", () => {
    const replay = toolReplay([{ type: "call", tool: "ask", input: {}, output: 1 }]);
    expect(() => replay.next("read_data")).toThrow(
      "the call diverged from its transcript: read_data where ask was",
    );
  });
});
