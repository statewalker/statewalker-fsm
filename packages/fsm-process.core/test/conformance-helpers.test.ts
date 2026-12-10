// The conformance entry's scenario helpers, from outside the package: a test elsewhere builds a
// library and runs it on an engine with a manual clock (`setup`), as the person `user`, and reads
// a run's history without stamps (`readEntries`).
import { readEntries, type Setup, setup, user } from "@statewalker/fsm-process.core/conformance";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { filesRunStore } from "../src/core/index.ts";
import { nodeBundler } from "../src/node/index.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const library = {
  "Once/process.json": file({ name: "Once", version: 1, description: "One step." }),
  "Once/process.fsm.json": file({
    key: "Once",
    description: "Do one thing.",
    outcome: "The thing is done.",
    transitions: [
      ["", "*", "Work"],
      ["Work", "done", ""],
    ],
    states: [
      {
        key: "Work",
        description: "Do the work.",
        outcome: "The work is done.",
        events: { done: "The work is done." },
      },
    ],
  }),
  "Once/triggers/work.ts": `export const Work = { watch: [], observe: () => "done" };\n`,
};

describe("@statewalker/fsm-process.core/conformance helpers", () => {
  it("setup, user and readEntries run a library and read its history", async () => {
    const host = { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) };
    const s: Setup = await setup(host, library);
    const run = await s.engine.start({
      process: s.hashes.get("Once") as string,
      actor: user,
      runId: "r1",
    });
    await run.finished;
    const entries = await readEntries(s.history, "r1");
    expect(entries.length).toBeGreaterThan(1);
    expect(entries.some((entry) => "stamp" in entry)).toBe(false);
    expect(user).toEqual({ kind: "person", id: "author" });
  });
});
