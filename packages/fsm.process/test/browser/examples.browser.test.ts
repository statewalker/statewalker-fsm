// The example processes in Chromium: the deterministic and sub-process ones run to their end with
// their scripted answers, built by esbuild-wasm, through the runner Node and workerd use too. The
// library's files are read at bundle time (Vite's glob import, as text).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import * as esbuild from "esbuild-wasm";
import wasmURL from "esbuild-wasm/esbuild.wasm?url";
import { beforeAll, describe, expect, it } from "vitest";
import { portableExamples } from "../../examples/catalog.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { esbuildBundler } from "../../src/definitions/index.ts";
import { runExample } from "../examples/run-example.ts";

const PREFIX = "../../examples/processes/";
const library: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob(["../../examples/processes/**/*", "!**/*.md", "!**/*.png", "!**/*.bundle"], {
      query: "?raw",
      import: "default",
      eager: true,
    }),
  ).map(([path, text]) => [path.slice(PREFIX.length), text]),
);

beforeAll(() => esbuild.initialize({ wasmURL, worker: true }));

describe("the examples in the browser", () => {
  for (const example of portableExamples()) {
    it(`${example.name} (${example.kind}) runs to its end with its scripted answers`, async () => {
      const outcome = await runExample(
        { bundler: esbuildBundler(esbuild), runStore: () => filesRunStore(new MemFilesApi()) },
        library,
        example,
      );
      expect(outcome.end).toMatchObject(example.ends);
      expect(outcome.unused).toBe(0);
      expect(outcome.variables).toMatchObject(example.variables ?? {});
    });
  }
});
