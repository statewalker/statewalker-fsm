// A store whose reads give one byte at a time, each after a turn of the event loop: two reads in
// flight interleave byte by byte, and a multi-byte character is always cut between two chunks.
// Used by the regression tests of statewalker-fsm#227 and #273 (a streaming TextDecoder shared by
// two reads completed one file's character with the other's bytes).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import type { RunFiles } from "../src/core/index.ts";

/** `content` given again one byte per chunk, each after a turn. */
export async function* oneByteAtATime(content: AsyncIterable<Uint8Array>) {
  for await (const chunk of content) {
    for (const byte of chunk) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      yield Uint8Array.of(byte);
    }
  }
}

/** `files` (a fresh memory store by default) whose reads give one byte at a time. */
export function byteByByte(files: RunFiles = new MemFilesApi() as unknown as RunFiles): RunFiles {
  return new Proxy(files, {
    get(target, key) {
      const value = Reflect.get(target, key) as unknown;
      if (key !== "read") return typeof value === "function" ? value.bind(target) : value;
      return (path: string, options?: { start?: number; length?: number }) =>
        oneByteAtATime(target.read(path, options));
    },
  }) as RunFiles;
}
