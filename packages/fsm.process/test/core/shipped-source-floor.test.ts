// A build of the engine lowered below ES2018 rewrites object spread into helper calls that the
// source the engine ships (the isolate's worker module, the trigger helpers) cannot reach. Such a
// build is refused where the isolate's source is made, naming the floor, and still builds process
// code (statewalker-fsm#423; the supported builds: isolate-kept-names.test.ts; the engine still
// imports: shipped-source-floor-import.test.ts).
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const FLOOR = /built for a target below ES2018/;

let dir: string;
let parts: { shimSource: (prelude: string) => string; triggersModuleSource: () => string };

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "fsm-source-floor-"));
  const src = new URL("../../src/", import.meta.url).pathname;
  const entry = join(dir, "entry.ts");
  await writeFile(
    entry,
    [
      `export { shimSource } from ${JSON.stringify(join(src, "core/isolate.ts"))};`,
      `export { triggersModuleSource } from ${JSON.stringify(join(src, "definitions/trigger-api.ts"))};`,
      ``,
    ].join("\n"),
  );
  const outfile = join(dir, "parts.mjs");
  await build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: "esm",
    platform: "neutral",
    target: "es2017",
    logLevel: "error",
  });
  parts = await import(pathToFileURL(outfile).href);
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("an engine built for ES2017", () => {
  it("refuses to make the isolate's worker module, naming the floor", () => {
    expect(() => parts.shimSource("")).toThrow(FLOOR);
  });

  it("still gives process code trigger helpers that run (they have no spread)", async () => {
    const source = parts.triggersModuleSource();
    const helpers = await import(
      `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
    );
    const folder = helpers.watchFolder("inbox", { added: "received" });
    expect(folder.init({ list: () => [{ name: "b" }, { name: "a" }] })).toEqual(["a", "b"]);
  });
});
