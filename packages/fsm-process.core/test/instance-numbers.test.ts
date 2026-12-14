// Instance numbers (statewalker-fsm#243, option b prototype): the mapping file's owner.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import {
  filesRunStore,
  forgetInstanceNumbers,
  INSTANCE_NUMBERS,
  instanceNumbers,
  parseInstanceNumbers,
  runFilePath,
  sameRunFiles,
} from "../src/core/index.ts";

const text = async (files: { read(p: string): AsyncIterable<Uint8Array> }, path: string) => {
  let out = "";
  for await (const b of files.read(path)) out += new TextDecoder().decode(b);
  return out;
};

describe("instance numbers", () => {
  it("numbers instances in the order first stored, parents first, one short line each", async () => {
    const store = filesRunStore(new MemFilesApi());
    const numbers = instanceNumbers(store.files, "r1");
    expect(await numbers.numberOf("root")).toBe(0);
    expect(await numbers.numberOf("root.2.1")).toBe(2);
    expect(await numbers.numberOf("root.2")).toBe(1);
    expect(await numbers.numberOf("root.3")).toBe(3);
    expect(await text(store.files, runFilePath("r1", INSTANCE_NUMBERS))).toBe(
      "1 0 2\n2 1 1\n3 0 3\n",
    );
    forgetInstanceNumbers(store.files, "r1");
    const again = instanceNumbers(store.files, "r1");
    expect(await again.instanceOf(2)).toBe("root.2.1");
    expect(await again.decode("root.9")).toBe("root.9");
    expect(await again.numberOf("root.2.2")).toBe(4);
  });

  it("ignores a torn last line, and starts the next one on a line of its own", async () => {
    expect(parseInstanceNumbers("1 0 1\n2 1")).toEqual({ lines: [[1, 0, 1]], torn: true });
    const store = filesRunStore(new MemFilesApi());
    await store.files.write(runFilePath("r1", INSTANCE_NUMBERS), [
      new TextEncoder().encode("1 0 1\n2 1"),
    ]);
    const numbers = instanceNumbers(store.files, "r1");
    expect(await numbers.numberOf("root.1.5")).toBe(2);
    expect(await text(store.files, runFilePath("r1", INSTANCE_NUMBERS))).toBe(
      "1 0 1\n2 1\n2 1 5\n",
    );
    forgetInstanceNumbers(store.files, "r1");
    expect(await instanceNumbers(store.files, "r1").instanceOf(2)).toBe("root.1.5");
  });

  it("is one numbering for every view of a store declared the same", async () => {
    const store = filesRunStore(new MemFilesApi());
    const view = new Proxy(store.files, {});
    sameRunFiles(view, store.files);
    const a = instanceNumbers(store.files, "r1");
    const b = instanceNumbers(view, "r1");
    expect(a).toBe(b);
    expect(await a.numberOf("root.1")).toBe(1);
    expect(await b.numberOf("root.2")).toBe(2);
  });
});
