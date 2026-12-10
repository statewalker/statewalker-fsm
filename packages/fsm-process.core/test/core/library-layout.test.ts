import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import {
  indexBundle,
  isPublished,
  listLibraryEntries,
  readBundleFiles,
  readBundleName,
  readLibraryEntry,
  writeBundle,
} from "../../src/core/index.ts";
import type { ProcessBundle } from "../../src/definitions/index.ts";
import {
  folderOf,
  isDefinitionFile,
  isInCodeFolder,
  promptFile,
  promptOf,
  surfaceStateOf,
} from "../../src/definitions/source-layout.ts";

const hash = "a".repeat(64);
const bundle = {
  manifest: { name: "Order", hash },
  chart: { key: "Order" },
  prompts: { Review: "# Review" },
  module: "export const triggers = {};",
} as unknown as ProcessBundle;

const text = async (files: MemFilesApi, path: string) => {
  let out = "";
  for await (const bytes of files.read(path)) out += new TextDecoder().decode(bytes);
  return out;
};

describe("process library layout", () => {
  it("stores a bundle under its hash once, and indexes it by name", async () => {
    const files = new MemFilesApi();
    expect(await writeBundle(files, bundle)).toBe(true);
    expect(await writeBundle(files, bundle)).toBe(false);
    expect(await isPublished(files, hash)).toBe(true);
    expect(await isPublished(files, "b".repeat(64))).toBe(false);
    expect(Object.keys((await readBundleFiles(files, hash)) ?? {}).sort()).toEqual([
      "process.fsm.json",
      "process.js",
      "process.json",
      "prompts/Review.md",
    ]);
    expect(await readBundleName(files, hash)).toBe("Order");

    await indexBundle(files, "Order", hash);
    await indexBundle(files, "Order", hash);
    expect(await text(files, "/index/processes/Order.json")).toBe(
      `{\n  "name": "Order",\n  "hashes": [\n    "${hash}"\n  ]\n}\n`,
    );
    expect(await readLibraryEntry(files, "Order")).toEqual({ name: "Order", hashes: [hash] });
    expect(await listLibraryEntries(files)).toEqual([{ name: "Order", hashes: [hash] }]);
  });
});

describe("process source folder", () => {
  it("tells the definition folders, prompts and surfaces apart", () => {
    expect(folderOf("handlers/llm/a.ts")).toBe("handlers");
    expect(folderOf("examples/a.json")).toBeUndefined();
    expect(isDefinitionFile("process.fsm.json")).toBe(true);
    expect(isDefinitionFile("README.md")).toBe(false);
    expect(isInCodeFolder("lib/data.json")).toBe(true);
    expect(isInCodeFolder("prompts/A.md")).toBe(false);
    expect(promptOf(promptFile("Review"))).toBe("Review");
    expect(surfaceStateOf("surfaces/Review.json")).toBe("Review");
    expect(surfaceStateOf("surfaces/a/b.json")).toBeUndefined();
  });
});
