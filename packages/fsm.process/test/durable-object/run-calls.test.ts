// The engine API between the run directory and run objects (statewalker/statewalker-root#770):
// a call made through `runObjectApi` is served by `serveRunCall` on the object's engine API, as
// the actor the object authenticates, its refusals and failures thrown again with their names.
import { describe, expect, it } from "vitest";
import type { Actor } from "../../src/core/index.ts";
import type { EngineApi, RunCopy } from "../../src/debug/index.ts";
import { runObjectApi, serveRunCall } from "../../src/durable-object/run-calls.ts";

const alice: Actor = { kind: "person", id: "alice" };

/** An object whose engine API is `api`, its actor read from `x-actor`. */
function objectOf(api: Partial<EngineApi>, seen: string[] = []) {
  return {
    async fetch(input: string | Request, init?: RequestInit) {
      const request = new Request(input, init);
      seen.push(new URL(request.url).pathname);
      const actor = { kind: "person" as const, id: request.headers.get("x-actor") ?? "nobody" };
      return serveRunCall(request, api as EngineApi, actor);
    },
  };
}
const headers = (actor: Actor) => ({ "x-actor": actor.id });

describe("run object calls", () => {
  it("serves a call as the actor the object authenticates, its arguments as given", async () => {
    const calls: unknown[] = [];
    const seen: string[] = [];
    const remote = runObjectApi(
      objectOf(
        {
          async cancel(actor, run, options) {
            calls.push([actor.id, run, options]);
            return { run, status: "cancelled" } as never;
          },
        },
        seen,
      ),
      "r1",
      headers,
    );
    expect(await remote.cancel(alice, "r1")).toEqual({ run: "r1", status: "cancelled" });
    expect(calls).toEqual([["alice", "r1", undefined]]);
    expect(seen).toEqual(["/runs/r1/api"]);
  });

  it("throws a refusal again with its name, message and fields", async () => {
    const remote = runObjectApi(
      objectOf({
        async run() {
          const error = Object.assign(new Error("alice may not run.read r1"), {
            act: "run.read",
          });
          error.name = "AccessDeniedError";
          throw error;
        },
      }),
      "r1",
      headers,
    );
    await expect(remote.run(alice, "r1")).rejects.toMatchObject({
      name: "AccessDeniedError",
      message: "alice may not run.read r1",
      act: "run.read",
    });
  });

  it("refuses what is no engine API call", async () => {
    const response = await serveRunCall(
      new Request("https://o/runs/r1/api", {
        method: "POST",
        body: JSON.stringify({ method: "constructor", args: [] }),
      }),
      {} as EngineApi,
      alice,
    );
    expect(response.status).toBe(400);
    expect(((await response.json()) as { error: { name: string } }).error.name).toBe("RangeError");
  });

  it("streams watch's events until the run ends, and a failure as an error", async () => {
    const remote = runObjectApi(
      objectOf({
        async *watch(_actor, run) {
          if (run === "gone")
            throw Object.assign(new Error("no run gone"), { name: "UnknownRunError" });
          yield { type: "log", run } as never;
          yield { type: "log", run } as never;
        },
      }),
      "r1",
      headers,
    );
    const events: unknown[] = [];
    for await (const event of remote.watch(alice, "r1")) events.push(event);
    expect(events).toEqual([
      { type: "log", run: "r1" },
      { type: "log", run: "r1" },
    ]);
    const failing = async () => {
      for await (const _ of remote.watch(alice, "gone"));
    };
    await expect(failing()).rejects.toMatchObject({ name: "UnknownRunError" });
  });
});

describe("run copies (Restart from here across objects)", () => {
  const bytes = (s: string) => new TextEncoder().encode(s);
  const text = (b: Uint8Array) => new TextDecoder().decode(b);
  async function* chunks(...parts: Uint8Array[]) {
    yield* parts;
  }
  /** A streamed bundle's bytes, joined. */
  const all = async (stream: AsyncIterable<Uint8Array>) => {
    const parts: Uint8Array[] = [];
    for await (const part of stream) parts.push(part);
    return join(parts);
  };
  async function* filesOf(list: Array<{ path: string; content: AsyncIterable<Uint8Array> }>) {
    yield* list;
  }
  const join = (parts: Uint8Array[]) => {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      out.set(p, at);
      at += p.length;
    }
    return out;
  };
  const read = async (stream: ReadableStream<Uint8Array>) => {
    const parts: Uint8Array[] = [];
    for await (const part of stream as unknown as AsyncIterable<Uint8Array>) parts.push(part);
    return join(parts);
  };
  /** A decoded copy as plain values: the bundle's text and each file's. */
  const plain = async (copy: RunCopy) => {
    // The bundle comes first in the body: read before the files.
    const bundle = text(await all(copy.bundle));
    const files: Array<[string, string]> = [];
    for await (const { path, content } of copy.working) {
      const parts: Uint8Array[] = [];
      for await (const part of content) parts.push(part);
      files.push([path, text(join(parts))]);
    }
    return { bundle, files };
  };
  /** The bytes as a stream of one-byte chunks: every record and frame split across chunks. */
  async function* byByte(all: Uint8Array) {
    for (let i = 0; i < all.length; i++) yield all.subarray(i, i + 1);
  }

  it("carry the bundle and the working files through one body, however it is chunked", async () => {
    const { decodeRunCopy, encodeRunCopy } = await import("../../src/durable-object/run-calls.ts");
    const copy = () => ({
      bundle: chunks(bytes("# v2 git bundle\n"), bytes("…")),
      working: filesOf([
        { path: "log/root/000.jsonl", content: chunks(bytes('{"a":1}\n'), bytes('{"b":2}\n')) },
        { path: "empty.txt", content: chunks() },
        { path: "run.json", content: chunks(bytes("{}")) },
      ]),
    });
    const expected = {
      bundle: "# v2 git bundle\n…",
      files: [
        ["log/root/000.jsonl", '{"a":1}\n{"b":2}\n'],
        ["empty.txt", ""],
        ["run.json", "{}"],
      ],
    };
    expect(await plain(await decodeRunCopy(encodeRunCopy(copy())))).toEqual(expected);
    const whole = await read(encodeRunCopy(copy()));
    expect(await plain(await decodeRunCopy(byByte(whole)))).toEqual(expected);
    // A reader that leaves a file unread still finds the next one.
    const skipping = await decodeRunCopy(chunks(whole));
    const paths: string[] = [];
    for await (const file of skipping.working) paths.push(file.path);
    expect(paths).toEqual(["log/root/000.jsonl", "empty.txt", "run.json"]);
  });

  it("are written as they are read: a file is read only once the body reaches it", async () => {
    // statewalker/statewalker-fsm#388: a copy was built, encoded and decoded whole in memory.
    const { decodeRunCopy, encodeRunCopy } = await import("../../src/durable-object/run-calls.ts");
    const opened: string[] = [];
    const big = 4 * 1024 * 1024;
    const lazily = (path: string, size: number) => ({
      path,
      content: (async function* () {
        opened.push(path);
        for (let at = 0; at < size; at += 65536) yield new Uint8Array(Math.min(65536, size - at));
      })(),
    });
    const stream = encodeRunCopy({
      bundle: chunks(bytes("b")),
      working: filesOf([lazily("a.bin", big), lazily("b.bin", big)]),
    });
    const copy = await decodeRunCopy(stream);
    expect(text(await all(copy.bundle))).toBe("b");
    expect(opened).toEqual([]);
    const files = copy.working[Symbol.asyncIterator]();
    const a = (await files.next()).value as { path: string; content: AsyncIterable<Uint8Array> };
    expect(a.path).toBe("a.bin");
    // Its bytes come in the pieces they were sent in, never joined into one buffer.
    let largest = 0;
    let total = 0;
    for await (const part of a.content) {
      largest = Math.max(largest, part.length);
      total += part.length;
    }
    expect(total).toBe(big);
    expect(largest).toBeLessThanOrEqual(65536);
    expect(opened).toEqual(["a.bin"]);
    expect((await files.next()).value?.path).toBe("b.bin");
    await files.return?.();
  });

  it("let their body go when left before any file is read (a failed unbundle)", async () => {
    // The gate of #404: `return()` on a generator never started skipped its cleanup, and the
    // original's `…/bundle` body stayed open.
    const { decodeRunCopy, encodeRunCopy } = await import("../../src/durable-object/run-calls.ts");
    const whole = await read(
      encodeRunCopy({
        bundle: chunks(bytes("b")),
        working: filesOf([{ path: "a", content: chunks(bytes("abc")) }]),
      }),
    );
    // The bundle's records: a copy without files, less its end record.
    const bundleOnly = await read(
      encodeRunCopy({ bundle: chunks(bytes("b")), working: filesOf([]) }),
    );
    const bundleRecords = bundleOnly.length - 4 - bytes(JSON.stringify({ end: true })).length;
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        // The bundle's record only: the rest has not come yet.
        controller.enqueue(whole.subarray(0, bundleRecords));
      },
      cancel() {
        cancelled = true;
      },
    });
    const copy = await decodeRunCopy(body);
    expect(text(await all(copy.bundle))).toBe("b");
    await copy.working[Symbol.asyncIterator]().return?.();
    expect(cancelled).toBe(true);
  });

  it("carry the bundle in frames as it is read, never joined (statewalker-fsm#410)", async () => {
    const { decodeRunCopy, encodeRunCopy } = await import("../../src/durable-object/run-calls.ts");
    const big = 8 * 1024 * 1024;
    let produced = 0;
    const bundle = (async function* () {
      for (let at = 0; at < big; at += 65536) {
        produced++;
        yield new Uint8Array(Math.min(65536, big - at)).fill(at / 65536);
      }
    })();
    const copy = await decodeRunCopy(
      encodeRunCopy({ bundle, working: filesOf([{ path: "a", content: chunks(bytes("x")) }]) }),
    );
    // Nothing of the bundle is read before its reader asks.
    expect(produced).toBeLessThanOrEqual(1);
    let largest = 0;
    let total = 0;
    let outstanding = 0;
    for await (const part of copy.bundle) {
      largest = Math.max(largest, part.length);
      outstanding = Math.max(outstanding, produced - Math.ceil((total + part.length) / 65536));
      total += part.length;
    }
    expect(total).toBe(big);
    expect(largest).toBeLessThanOrEqual(65536);
    expect(outstanding).toBeLessThanOrEqual(2);
    expect(await plain({ bundle: chunks(), working: copy.working })).toEqual({
      bundle: "",
      files: [["a", "x"]],
    });
  });

  it("skip a bundle left unread to reach the files, and read a length-prefixed bundle", async () => {
    const { decodeRunCopy, encodeRunCopy } = await import("../../src/durable-object/run-calls.ts");
    const skipped = await decodeRunCopy(
      encodeRunCopy({
        bundle: chunks(bytes("abc"), bytes("def")),
        working: filesOf([{ path: "a", content: chunks(bytes("x")) }]),
      }),
    );
    const paths: string[] = [];
    for await (const file of skipped.working) paths.push(file.path);
    expect(paths).toEqual(["a"]);
    // A copy of before #410: `{"bundle":<length>}`, then the bundle's bytes.
    const u32 = (n: number) => {
      const out = new Uint8Array(4);
      new DataView(out.buffer).setUint32(0, n);
      return out;
    };
    const record = (value: unknown) => {
      const json = bytes(JSON.stringify(value));
      return [u32(json.length), json];
    };
    const old = join([
      ...record({ bundle: 6 }),
      bytes("bundle"),
      ...record({ file: "a" }),
      u32(1),
      bytes("x"),
      u32(0),
      ...record({ end: true }),
    ]);
    expect(await plain(await decodeRunCopy(byByte(old)))).toEqual({
      bundle: "bundle",
      files: [["a", "x"]],
    });
  });

  it("carry the LFS objects between the bundle and the files (statewalker-fsm#411)", async () => {
    const { decodeRunCopy, encodeRunCopy } = await import("../../src/durable-object/run-calls.ts");
    const oid = (c: string) => c.repeat(64);
    async function* lfsOf(
      list: Array<{ oid: string; size?: number; content: AsyncIterable<Uint8Array> }>,
    ) {
      yield* list;
    }
    const copy = () => ({
      bundle: chunks(bytes("bundle")),
      lfs: lfsOf([
        { oid: oid("a"), size: 6, content: chunks(bytes("abc"), bytes("def")) },
        { oid: oid("b"), content: chunks(bytes("x")) },
      ]),
      working: filesOf([{ path: "f", content: chunks(bytes("file")) }]),
    });
    const whole = await read(encodeRunCopy(copy()));
    const decoded = await decodeRunCopy(byByte(whole));
    expect(text(await all(decoded.bundle))).toBe("bundle");
    const objects: Array<[string, number | undefined, string]> = [];
    for await (const o of decoded.lfs ?? [])
      objects.push([o.oid, o.size, text(await all(o.content))]);
    expect(objects).toEqual([
      [oid("a"), 6, "abcdef"],
      [oid("b"), undefined, "x"],
    ]);
    expect(await plain({ bundle: chunks(), working: decoded.working })).toEqual({
      bundle: "",
      files: [["f", "file"]],
    });
    // Left unread, bundle and LFS objects alike, the files still come.
    const skipping = await decodeRunCopy(chunks(whole));
    const paths: string[] = [];
    for await (const file of skipping.working) paths.push(file.path);
    expect(paths).toEqual(["f"]);
    // An LFS object read in part: the next one still comes whole.
    const partial = await decodeRunCopy(chunks(whole));
    await all(partial.bundle);
    const seen: string[] = [];
    for await (const o of partial.lfs ?? []) {
      seen.push(o.oid);
      for await (const _ of o.content) break;
    }
    expect(seen).toEqual([oid("a"), oid("b")]);
    // An oid that is not one is refused.
    const bad = await decodeRunCopy(
      encodeRunCopy({
        bundle: chunks(),
        lfs: lfsOf([{ oid: "../x", content: chunks(bytes("x")) }]),
        working: filesOf([]),
      }),
    );
    await all(bad.bundle);
    await expect(
      (async () => {
        for await (const _ of bad.lfs ?? []) {
          // none
        }
      })(),
    ).rejects.toThrow(/no oid/);
  });

  it("refuses a file that leaves the run folder, and a body shorter than it says", async () => {
    const { decodeRunCopy, encodeRunCopy } = await import("../../src/durable-object/run-calls.ts");
    const of = (path: string) =>
      encodeRunCopy({
        bundle: chunks(bytes("b")),
        working: filesOf([{ path, content: chunks(bytes("x")) }]),
      });
    for (const path of ["../other/run.json", ".git/refs/heads/main", "a//b"]) {
      await expect(plain(await decodeRunCopy(of(path)))).rejects.toThrow(/leaves its folder/);
    }
    const whole = await read(
      encodeRunCopy({
        bundle: chunks(bytes("bundle")),
        working: filesOf([{ path: "a", content: chunks(bytes("abc")) }]),
      }),
    );
    // Cut inside the file, inside the bundle, and inside its first record.
    await expect(
      plain(await decodeRunCopy(chunks(whole.subarray(0, whole.length - 20)))),
    ).rejects.toThrow(/ends before/);
    const first = 4 + bytes(JSON.stringify({ bundle: "frames" })).length;
    await expect(plain(await decodeRunCopy(chunks(whole.subarray(0, first + 6))))).rejects.toThrow(
      /ends before/,
    );
    await expect(decodeRunCopy(chunks(whole.subarray(0, 8)))).rejects.toThrow(/ends before/);
    await expect(decodeRunCopy(chunks(bytes("not a copy at all")))).rejects.toThrow(RangeError);
  });
});
