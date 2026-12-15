// Folder downloads as one archive (statewalker-root#649): zip or tar.gz, written on the fly by
// webrun-vcs's `git archive` writers (the zip and tar writers its ArchiveCommand runs) and handed
// out as they are written: a file above the streaming threshold is streamed into the archive from
// its source (an LFS file from its object), so neither a file nor the archive is held whole. The
// writers wait while their reader lags (backpressure), and gzip is the platform's
// CompressionStream (Node, browsers, workerd), streamed too.
import { TarArchiveWriter, ZipArchiveWriter } from "@statewalker/vcs-commands/commands";
import type { ArchiveFile, ArchiveFormat, ArchiveOptions } from "../../history/index.ts";

/** Files at most this size are read whole into their entry; larger ones are streamed. */
export const STREAM_THRESHOLD = 1024 * 1024;
/** The bytes written ahead of the reader before the writer waits. */
const HIGH_WATER = 1024 * 1024;

const MODE_FILE = 0o100644;
const MODE_DIR = 0o040000;
const NO_ID = "0".repeat(40);

const encoder = new TextEncoder();

async function readAll(content: AsyncIterable<Uint8Array>, size: number): Promise<Uint8Array> {
  const out = new Uint8Array(size);
  let offset = 0;
  for await (const part of content) {
    if (offset + part.length > size) throw new Error("a file grew while it was archived");
    out.set(part, offset);
    offset += part.length;
  }
  if (offset !== size) throw new Error("a file shrank while it was archived");
  return out;
}

/** A one-reader queue of chunks: `push` waits while the reader is `HIGH_WATER` bytes behind. */
function channel() {
  const chunks: Uint8Array[] = [];
  let queued = 0;
  let done = false;
  let failure: { error: unknown } | undefined;
  let wakeReader: (() => void) | undefined;
  let wakeWriter: (() => void) | undefined;
  let cancelled = false;
  const wake = () => {
    wakeReader?.();
    wakeReader = undefined;
  };
  return {
    async push(chunk: Uint8Array) {
      if (cancelled) throw new Error("the archive's reader went away");
      // A writer may reuse its buffer once the call returns: keep a copy.
      chunks.push(chunk.slice());
      queued += chunk.length;
      wake();
      while (queued > HIGH_WATER && !cancelled) {
        await new Promise<void>((resolve) => {
          wakeWriter = resolve;
        });
      }
      if (cancelled) throw new Error("the archive's reader went away");
    },
    close(error?: unknown) {
      done = true;
      if (error !== undefined) failure = { error };
      wake();
    },
    async *read(): AsyncGenerator<Uint8Array> {
      try {
        while (true) {
          const chunk = chunks.shift();
          if (chunk) {
            queued -= chunk.length;
            if (queued <= HIGH_WATER) {
              wakeWriter?.();
              wakeWriter = undefined;
            }
            yield chunk;
            continue;
          }
          if (done) {
            if (failure) throw failure.error;
            return;
          }
          await new Promise<void>((resolve) => {
            wakeReader = resolve;
          });
        }
      } finally {
        cancelled = true;
        wakeWriter?.();
      }
    },
  };
}

/** Bytes through the platform's gzip, streamed. */
async function* gzip(input: AsyncIterable<Uint8Array>): AsyncGenerator<Uint8Array> {
  const source = input[Symbol.asyncIterator]();
  const readable = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const next = await source.next();
      if (next.done) controller.close();
      else controller.enqueue(next.value);
    },
    async cancel() {
      await source.return?.();
    },
  }).pipeThrough(
    new CompressionStream("gzip") as unknown as TransformStream<Uint8Array, Uint8Array>,
  );
  const reader = readable.getReader();
  let finished = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        finished = true;
        return;
      }
      yield value;
    }
  } finally {
    // A reader that leaves early stops the archive's writer too.
    if (!finished) await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

/** The folders on the way to `path` (each ending in `/`), the shortest first. */
function foldersOf(path: string): string[] {
  const parts = path.split("/").slice(0, -1);
  return parts.map((_, i) => `${parts.slice(0, i + 1).join("/")}/`);
}

/**
 * Writes `files` as one archive of `format`, streamed: the bytes come as they are written. Files
 * come in the order given, each folder entry before its first file; their paths are the archive's
 * (relative, `/`-separated). A file's `open` is called once, when its entry is written; one it
 * finds missing is left out.
 */
export function writeArchive(
  format: ArchiveFormat,
  files: AsyncIterable<ArchiveFile>,
  options: ArchiveOptions = {},
): AsyncIterable<Uint8Array> {
  const out = channel();
  const settings = {
    // The entries' time in seconds (git takes a commit's committer time).
    time: Math.floor((options.time ?? Date.now()) / 1000),
    compressionLevel: -1,
    output: (chunk: Uint8Array) => out.push(chunk),
    ...(options.comment ? { commitId: options.comment } : {}),
  };
  const writer =
    format === "zip"
      ? new ZipArchiveWriter({ ...settings, localTzOffset: () => 0 })
      : new TarArchiveWriter(settings);
  let started = false;
  const run = async () => {
    const written = new Set<string>();
    const entry = async (e: Parameters<typeof writer.entry>[0]) => {
      const refused = await writer.entry(e);
      if (refused) throw new Error(refused);
    };
    for await (const file of files) {
      const opened = await file.open();
      if (!opened) continue;
      const { size, content } = opened;
      for (const folder of foldersOf(file.path)) {
        if (written.has(folder)) continue;
        written.add(folder);
        await entry({
          path: encoder.encode(folder),
          mode: MODE_DIR,
          id: NO_ID,
          content: new Uint8Array(),
        });
      }
      const path = encoder.encode(file.path);
      if (size <= STREAM_THRESHOLD) {
        await entry({ path, mode: MODE_FILE, id: NO_ID, content: await readAll(content, size) });
      } else {
        await entry({
          path,
          mode: MODE_FILE,
          id: NO_ID,
          content: new Uint8Array(),
          streamed: true,
          stream: content,
          size,
        });
      }
    }
    await writer.finish();
  };
  const archive: AsyncIterable<Uint8Array> = {
    [Symbol.asyncIterator]() {
      if (started) throw new Error("an archive is read once");
      started = true;
      run().then(
        () => out.close(),
        (error) => out.close(error),
      );
      return out.read();
    },
  };
  return format === "zip" ? archive : gzip(archive);
}
