// The isolate's worker module gets functions from the engine's own source (`fn.toString()`). A
// build that keeps function names (esbuild's `keepNames`: wrangler's default, and CellB's) adds
// calls of its `__name` helper inside them, a helper the worker module did not have: a scripted
// stand-in then failed at once on CellB with "__name is not defined" (statewalker-fsm#329).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

let dir: string;
let shimSource: (prelude: string) => string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "fsm-kept-names-"));
  const out = join(dir, "isolate.mjs");
  await build({
    entryPoints: [new URL("../../src/core/isolate.ts", import.meta.url).pathname],
    outfile: out,
    bundle: true,
    format: "esm",
    platform: "neutral",
    keepNames: true,
    logLevel: "error",
  });
  ({ shimSource } = await import(pathToFileURL(out).href));
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("the isolate's worker module, from an engine built with kept names", () => {
  it("runs a scripted stand-in, its guarded inputs included", async () => {
    const prelude = [
      "class WorkerEntrypoint {}",
      "const mod = { scripted: { Draft: (call) => ({ outputs: { seen: call.inputs.text, typo: call.inputs.txt } }) } };",
    ].join("\n");
    const source = shimSource(prelude);
    const url = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
    const { default: Entrypoint } = await import(url);
    const events: unknown[] = [];
    const host = {
      call: async (name: string, event: unknown) => {
        if (name === "event") events.push(event);
        return { value: undefined };
      },
    };
    await new Entrypoint().standIn("Draft", { inputs: { text: "hello" }, tools: [] }, host);
    expect(events).toEqual([
      expect.objectContaining({ type: "text", text: expect.stringContaining('input "txt"') }),
      { type: "result", outputs: { seen: "hello", typo: undefined } },
    ]);
  });
});
