// The engine built for ES2017 still imports: only making the isolate's source refuses such a build
// (statewalker-fsm#423; the refusal: shipped-source-floor.test.ts). The module built here is the
// in-process isolate loader, the one module of the root and node entries that makes the shim; the
// whole engine imports the same way, but takes too long to load for the CI test budget.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { afterAll, beforeAll, expect, it } from "vitest";

let dir: string;
let outfile: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "fsm-source-floor-import-"));
  outfile = join(dir, "engine.mjs");
  await build({
    entryPoints: [new URL("../../src/core/isolated-loader.ts", import.meta.url).pathname],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    target: "es2017",
    logLevel: "error",
  });
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

it("an engine built for ES2017 imports its isolate loader", async () => {
  const loader = await import(pathToFileURL(outfile).href);
  expect(typeof loader.isolatedLoader).toBe("function");
});
