// DAP's framing and the names of function breakpoints.
import { describe, expect, it } from "vitest";
import { encodeMessage, parseFunctionBreakpoint, readMessages } from "../src/index.ts";

type Listener = (chunk: Uint8Array | string) => void;

function feed(chunks: Array<Uint8Array | string>) {
  let listener: Listener = () => {};
  const messages: unknown[] = [];
  const errors: Error[] = [];
  readMessages(
    { on: (_event: "data", l: Listener) => (listener = l) },
    (m) => messages.push(m),
    (e) => errors.push(e),
  );
  for (const chunk of chunks) listener(chunk);
  return { messages, errors };
}

describe("the DAP framing", () => {
  it("reads messages split anywhere, multi-byte characters included", () => {
    const first = encodeMessage({ seq: 1, text: "ünïcødé ✓" });
    const second = encodeMessage({ seq: 2 });
    const all = new Uint8Array([...first, ...second]);
    const chunks: Uint8Array[] = [];
    for (let i = 0; i < all.length; i += 3) chunks.push(all.slice(i, i + 3));
    expect(feed(chunks).messages).toEqual([{ seq: 1, text: "ünïcødé ✓" }, { seq: 2 }]);
  });

  it("counts the length in bytes, not characters", () => {
    const text = new TextDecoder().decode(encodeMessage({ s: "✓" }));
    expect(text).toMatch(/^Content-Length: 11\r\n\r\n/);
  });

  it("skips a body that is not JSON and reads on", () => {
    const bad = "Content-Length: 3\r\n\r\nnot";
    const { messages, errors } = feed([bad, encodeMessage({ ok: true })]);
    expect(messages).toEqual([{ ok: true }]);
    expect(errors).toHaveLength(1);
  });
});

describe("function breakpoint names", () => {
  it("reads kind, name and process", () => {
    expect(parseFunctionBreakpoint("Review")).toEqual({ kind: "state", state: "Review" });
    expect(parseFunctionBreakpoint("state:Review")).toEqual({ kind: "state", state: "Review" });
    expect(parseFunctionBreakpoint("Expense/event:approved")).toEqual({
      kind: "event",
      event: "approved",
      process: "Expense",
    });
    expect(parseFunctionBreakpoint("spawn:Child")).toEqual({ kind: "spawn", child: "Child" });
    expect(parseFunctionBreakpoint("spawn:")).toEqual({ kind: "spawn" });
    expect(parseFunctionBreakpoint("check:*")).toEqual({ kind: "check" });
  });

  it("says why a name cannot be read", () => {
    expect(parseFunctionBreakpoint("data:n")).toMatchObject({
      message: expect.stringMatching(/kind/),
    });
    expect(parseFunctionBreakpoint("state:")).toMatchObject({
      message: expect.stringMatching(/no state/),
    });
    expect(parseFunctionBreakpoint("/state:A")).toMatchObject({
      message: expect.stringMatching(/process/),
    });
  });
});
