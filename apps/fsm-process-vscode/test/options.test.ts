import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DOCUMENT_SELECTOR, SERVER_BIN, serverCommand } from "../src/options.ts";

const bin = process.platform === "win32" ? `${SERVER_BIN}.cmd` : SERVER_BIN;

describe("serverCommand", () => {
  it("runs the configured command as given", () => {
    expect(serverCommand(["node", "/x/bin.js", "--stdio"], ["/w"], () => true)).toEqual({
      command: "node",
      args: ["/x/bin.js", "--stdio"],
    });
  });

  it("prefers the workspace's own server, on stdio", () => {
    const local = join("/w2", "node_modules", ".bin", bin);
    expect(serverCommand([], ["/w1", "/w2"], (p) => p === local)).toEqual({
      command: local,
      args: ["--stdio"],
    });
  });

  it("falls back to the server on the PATH", () => {
    expect(serverCommand(undefined, ["/w"], () => false)).toEqual({
      command: bin,
      args: ["--stdio"],
    });
  });
});

describe("DOCUMENT_SELECTOR", () => {
  it("selects a process folder's manifest and chart", () => {
    expect(DOCUMENT_SELECTOR.map((s) => s.pattern)).toEqual([
      "**/process.fsm.json",
      "**/process.json",
    ]);
  });
});
