// The conformance suite in Chromium: every engine scenario, bundled by esbuild-wasm, on an
// in-memory run store, scale scenarios at a tenth of their size. New scenarios join by being exported from the conformance entry.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import * as esbuild from "esbuild-wasm";
import wasmURL from "esbuild-wasm/esbuild.wasm?url";
import { beforeAll, describe, it } from "vitest";
import { scenarios } from "../../src/conformance/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { esbuildBundler } from "../../src/definitions/index.ts";

beforeAll(() => esbuild.initialize({ wasmURL, worker: true }));

describe("conformance suite in the browser, in-memory run store", () => {
  for (const scenario of scenarios) {
    it(scenario.name, () =>
      scenario.run({
        bundler: esbuildBundler(esbuild),
        runStore: () => filesRunStore(new MemFilesApi()),
        scale: 0.1,
      }),
    );
  }
});
