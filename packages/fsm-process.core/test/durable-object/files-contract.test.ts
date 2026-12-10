// The FilesApi contract of the SQLite run store, checked on the in-memory FilesApi: the cases
// describe webrun-files' behaviour, not the SQLite store's.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, it } from "vitest";
import { type FullFiles, filesContract } from "./files-contract.ts";

describe("files contract on MemFilesApi", () => {
  for (const test of filesContract) {
    it(test.name, () => {
      const files = new MemFilesApi() as unknown as FullFiles;
      return test.run({
        files,
        async append(path, bytes) {
          const parts: Uint8Array[] = [];
          if (await files.exists(path)) for await (const p of files.read(path)) parts.push(p);
          await files.write(path, [...parts, bytes]);
        },
      });
    });
  }
});
