// The engine API between objects (statewalker/statewalker-root#770): the run directory calls the
// engine API of a run's object over its `fetch`, one request per call, made by the actor the
// host authenticated (the run object's `actorOf`). The one owner of the calls' wire shape:
//
//   POST …/<run>/api   {"method": "<an engine API method>", "args": [...]}   (without the actor)
//   200 {"value": <its result>}               an answer
//   4xx/5xx {"error": {"name", "message", …}} a refusal or a failure, thrown again by the caller
//                                             as an Error with the same name, message and fields
//   200 application/x-ndjson                  `watch`: one event per line, until the run ends
//
// Restart from here across objects (debug's restart-across.ts) takes two more calls:
//
//   POST …/<run>/bundle                       the original's object: a copy of its run
//                                             (application/octet-stream, below)
//   POST …/<alt>/restart  x-restart: {"run", "at", "agents"?, "jobs"?, "paused"?}, no body: the
//                                             alternative's object fetches the original's copy
//                                             from the original's object (`…/<run>/bundle`, as
//                                             the same actor), unbundles it and makes the
//                                             alternative; 200 {"value": RunInfo}. A body is
//                                             refused: the alternative's history is never what
//                                             its caller sends (statewalker-fsm#387)
//
// A copy of a run (debug's `RunCopy`) is one stream of records, each a 4-byte length and a JSON
// header: {"bundle": "frames"} and the bundle's bytes as frames (a 4-byte length, the bytes), up to
// an empty frame; then per LFS object {"lfs": <oid>, "size": <bytes>} and its bytes as frames
// (statewalker-fsm#411); then per working file {"file": <path>} and its bytes as frames; then
// {"end": true}. It is written as it is read and read as it comes: neither a working file
// (statewalker-fsm#388) nor the bundle (statewalker-fsm#410) is held whole on either side. A copy
// of before #410 ({"bundle": <bytes>} and the bundle's bytes) still reads.
//
// Arguments and results are JSON; an argument left out (undefined) travels as null and is
// undefined again when served.
import { type Actor, isRunId, utf8Decode, utf8Lines } from "../core/index.ts";
import {
  ENGINE_API_METHODS,
  type EngineApi,
  type EngineApiEvent,
  type RestartRequest,
  type RunCopy,
  type RunCopyFile,
  type RunCopyOptions,
  type RunInfo,
} from "../debug/index.ts";
import type { RunLfsObject } from "../history/index.ts";
import type { FetcherLike } from "./directory.ts";

/**
 * What a copy asked of `…/<run>/bundle` carries (statewalker-fsm#491): `{"bundle": false, "lfs":
 * [<oid>, …], "head"?: <commit>, "working"?: false}`, a shallow copy's (no bundle, those LFS
 * objects, the working files that `head`, the commit it checks out, does not hold; with
 * `"working": false` none, as a copy completing asks, statewalker-fsm#492); absent, the whole copy.
 */
const COPY_HEADER = "x-copy";
const isOid = (value: unknown) => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);

/** The copy a request of `…/<run>/bundle` asks for; throws a RangeError on a malformed one. */
export function copyOptionsOf(request: Request): RunCopyOptions {
  const header = request.headers.get(COPY_HEADER);
  if (header === null) return {};
  let asked: { bundle?: unknown; lfs?: unknown };
  try {
    asked = JSON.parse(header) as typeof asked;
  } catch {
    throw new RangeError(`${COPY_HEADER} is not JSON`);
  }
  const working = (asked as { working?: unknown })?.working;
  const head = (asked as { head?: unknown })?.head;
  if (
    asked?.bundle !== false ||
    !Array.isArray(asked.lfs) ||
    !asked.lfs.every(isOid) ||
    (working !== undefined && working !== false) ||
    (head !== undefined && !(typeof head === "string" && /^[0-9a-f]{40}$/.test(head)))
  ) {
    throw new RangeError(
      `${COPY_HEADER} asks {"bundle": false, "lfs": [<sha-256>, …], "head"?: <commit>, "working"?: false}`,
    );
  }
  return {
    bundle: false,
    lfs: asked.lfs as string[],
    ...(working === false ? { working: false as const } : {}),
    ...(head ? { head: head as string } : {}),
  };
}

/** The error a refusal or failure of a run object carried (its JSON body), thrown again. */
export async function failureOf(response: Response, what: string): Promise<Error> {
  const body = (await response.json().catch(() => ({}))) as { error?: unknown };
  return decodeError(body.error ?? { message: `${what}: ${response.status}` });
}

/** The action of a run object's path the calls go to: `…/<run>/api`. */
export const RUN_CALLS = "api";
/** The actions of Restart from here across objects: `…/<run>/bundle`, `…/<alt>/restart`. */
export const RUN_BUNDLE = "bundle";
export const RUN_RESTART = "restart";
const RESTART_HEADER = "x-restart";

const METHODS = new Set<string>(ENGINE_API_METHODS);
const NDJSON = "application/x-ndjson";
const encoder = new TextEncoder();

/** The status a refusal or failure is answered with, by its error's name. */
const STATUS: Record<string, number> = {
  AccessDeniedError: 403,
  UnknownRunError: 404,
  RunNotLiveError: 409,
  RunIdError: 409,
  ArchivedRunError: 409,
  ArchiveRefusedError: 409,
  IncompleteAlternativesError: 409,
  BeginRefusedError: 409,
  ReloadRefusedError: 409,
  NoArchiveStoreError: 409,
  RangeError: 400,
};

/** An error as the wire carries it: its name, message and own JSON fields (a report, a run). */
function encodeError(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { name: "Error", message: String(error) };
  const fields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(error)) {
    if (key !== "stack" && key !== "cause") fields[key] = value;
  }
  return { ...fields, name: error.name, message: error.message };
}

/** The error a refusal or failure carried, thrown again on the caller's side. */
export function decodeError(encoded: unknown): Error {
  const { name, message, ...fields } = (encoded ?? {}) as Record<string, unknown>;
  const error = new Error(typeof message === "string" ? message : "the run object failed");
  if (typeof name === "string") error.name = name;
  Object.assign(error, fields);
  return error;
}

const answer = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** A refusal or failure as the wire answers it: thrown again with its name by the caller. */
export const failure = (error: unknown) => {
  const encoded = encodeError(error);
  return answer({ error: encoded }, STATUS[encoded.name as string] ?? 500);
};

/** `watch`'s events as NDJSON lines, until the run ends or the caller goes. */
function streamed(events: AsyncIterable<EngineApiEvent>, signal: AbortController): Response {
  const iterator = events[Symbol.asyncIterator]();
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const next = await iterator.next();
        if (next.done) controller.close();
        else controller.enqueue(encoder.encode(`${JSON.stringify(next.value)}\n`));
      } catch (error) {
        controller.enqueue(encoder.encode(`${JSON.stringify({ error: encodeError(error) })}\n`));
        controller.close();
      }
    },
    cancel() {
      signal.abort();
      void iterator.return?.();
    },
  });
  return new Response(body, { headers: { "content-type": NDJSON } });
}

/** The calls whose first argument is not a run (they span runs, or name a Debug session). */
const NOT_ON_A_RUN = new Set<string>([
  "publish",
  "processes",
  "definition",
  "runs",
  "start",
  "session",
  "updateSession",
  "historyWindow",
  "timeline",
  "detach",
]);

/** The run a call is about: its first argument, or the run a start names. */
function runOfCall(method: string, args: unknown[]): unknown {
  if (method === "start") return (args[0] as { runId?: unknown } | undefined)?.runId;
  return NOT_ON_A_RUN.has(method) ? undefined : args[0];
}

/**
 * Serves one engine API call of `request` on `api`, made by `actor`. With `run` (the run the
 * object's path names), a call about another run, or a start of another, is refused (`RunIdError`):
 * an object holds the run of its name only.
 */
export async function serveRunCall(request: Request, api: EngineApi, actor: Actor, run?: string) {
  if (request.method !== "POST")
    return answer({ error: { name: "Error", message: "POST a call" } }, 405);
  let call: { method?: unknown; args?: unknown };
  try {
    call = (await request.json()) as typeof call;
  } catch {
    return failure(new RangeError("a call is JSON"));
  }
  const { method, args } = call;
  if (typeof method !== "string" || !METHODS.has(method) || !Array.isArray(args)) {
    return failure(new RangeError(`not an engine API call: ${JSON.stringify(method)}`));
  }
  const given = args.map((arg) => (arg === null ? undefined : arg));
  const about = runOfCall(method, given);
  if (run !== undefined && (about !== undefined || method === "start") && about !== run) {
    return failure(
      Object.assign(new Error(`this object serves run ${run}, not ${JSON.stringify(about)}`), {
        name: "RunIdError",
      }),
    );
  }
  if (method === "watch") {
    const stop = new AbortController();
    const [run, options] = given as [string, { signal?: AbortSignal } | undefined];
    try {
      const events = api.watch(actor, run, { ...options, signal: stop.signal });
      return streamed(events, stop);
    } catch (error) {
      return failure(error);
    }
  }
  try {
    const fn = api[method as keyof EngineApi] as (actor: Actor, ...args: unknown[]) => unknown;
    const value = await fn.call(api, actor, ...given);
    return answer({ value: value ?? null });
  } catch (error) {
    return failure(error);
  }
}

/** The lines of an NDJSON body, parsed. */
async function* lines(body: ReadableStream<Uint8Array>): AsyncGenerator<unknown> {
  const reader = body.getReader();
  async function* chunks() {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      yield value;
    }
  }
  try {
    for await (const line of utf8Lines(chunks())) if (line) yield JSON.parse(line);
  } finally {
    void reader.cancel().catch(() => {});
  }
}

/**
 * The engine API of the object holding `run`, called over its `fetch` (`object`: the run's
 * object stub). Each call's actor goes as the host's request says (`actorHeaders`); the object
 * authenticates it with its `actorOf`.
 */
export function runObjectApi(
  object: FetcherLike,
  run: string,
  actorHeaders: (actor: Actor) => Record<string, string>,
): EngineApi {
  const url = `https://run-object/runs/${encodeURIComponent(run)}/${RUN_CALLS}`;
  const send = (actor: Actor, method: string, args: unknown[], signal?: AbortSignal) =>
    object.fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...actorHeaders(actor) },
      body: JSON.stringify({ method, args: args.map((arg) => arg ?? null) }),
      ...(signal ? { signal } : {}),
    });
  const call = async (actor: Actor, method: string, args: unknown[]) => {
    const response = await send(actor, method, args);
    const body = (await response.json().catch(() => ({}))) as { value?: unknown; error?: unknown };
    if (!response.ok || "error" in body) {
      throw decodeError(body.error ?? { message: `${method}: ${response.status}` });
    }
    return body.value ?? undefined;
  };
  const api: Record<string, unknown> = {};
  for (const method of ENGINE_API_METHODS) {
    api[method] = (actor: Actor, ...args: unknown[]) => call(actor, method, args);
  }
  api.watch = async function* (actor: Actor, watched: string, options?: { signal?: AbortSignal }) {
    const { signal, ...rest } = options ?? {};
    const response = await send(actor, "watch", [watched, rest], signal);
    if (!response.ok || !response.body) {
      const body = (await response.json().catch(() => ({}))) as { error?: unknown };
      throw decodeError(body.error ?? { message: `watch: ${response.status}` });
    }
    for await (const line of lines(response.body)) {
      const event = line as EngineApiEvent | { error: unknown };
      if ("error" in event) throw decodeError(event.error);
      yield event;
    }
  };
  api.as = () => {
    throw new Error("a run object's API is bound to an actor by the federation, not here");
  };
  return api as EngineApi;
}

/** The largest record header of a run copy (a path, a size): what a reader allocates for one. */
const MAX_COPY_HEADER = 64 * 1024;
/** The largest frame of a working file's bytes a reader takes. */
const MAX_COPY_FRAME = 16 * 1024 * 1024;

const u32 = (n: number) => {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, n);
  return out;
};
const record = (header: unknown) => {
  const json = encoder.encode(JSON.stringify(header));
  return [u32(json.length), json];
};

/** Bytes as frames (`<u32 length><bytes>`), ended by an empty frame. */
async function* frames(content: AsyncIterable<Uint8Array>): AsyncGenerator<Uint8Array> {
  for await (const chunk of content) {
    if (!chunk.length) continue;
    yield u32(chunk.length);
    yield chunk;
  }
  yield u32(0);
}

/**
 * A run copy as one body, written as it is read: its bundle's bytes in frames as the bundle is
 * written (statewalker/statewalker-fsm#410: its length is not known up front, and it is never
 * held), then each working file's bytes as the file is read (`copy.working` is iterated as the
 * stream is pulled).
 */
export function encodeRunCopy(copy: RunCopy): ReadableStream<Uint8Array> {
  async function* parts(): AsyncGenerator<Uint8Array> {
    yield* record({ bundle: "frames" });
    yield* frames(copy.bundle);
    // The LFS objects beside the bundle (statewalker-fsm#411), each as frames.
    for await (const { oid, size, content } of copy.lfs ?? []) {
      yield* record(size === undefined ? { lfs: oid } : { lfs: oid, size });
      yield* frames(content);
    }
    for await (const { path, content } of copy.working) {
      yield* record({ file: path });
      yield* frames(content);
    }
    yield* record({ end: true });
  }
  const it = parts();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const next = await it.next();
        if (next.done) controller.close();
        else controller.enqueue(next.value);
      } catch (error) {
        controller.error(error);
      }
    },
    async cancel() {
      await it.return(undefined);
    },
  });
}

/** Reads a byte stream in pieces of the sizes asked for, holding no more than one chunk ahead. */
function byteReader(body: AsyncIterable<Uint8Array>) {
  const it = body[Symbol.asyncIterator]();
  let held: Uint8Array = new Uint8Array(0);
  // Asked for only once what it holds is taken.
  const more = async () => {
    for (;;) {
      const next = await it.next();
      if (next.done) return false;
      if (next.value.length) {
        held = next.value;
        return true;
      }
    }
  };
  return {
    /** Exactly `size` bytes, in a buffer of their own (the pack reader reads one from its start). */
    async exactly(size: number): Promise<Uint8Array> {
      const out = new Uint8Array(size);
      let at = 0;
      while (at < size) {
        if (!held.length && !(await more())) {
          throw new RangeError("a run copy that ends before its last record");
        }
        const take = Math.min(size - at, held.length);
        out.set(held.subarray(0, take), at);
        held = held.subarray(take);
        at += take;
      }
      return out;
    },
    /** Up to `size` bytes as they came (no copy), at least one. */
    async some(size: number): Promise<Uint8Array> {
      if (!held.length && !(await more())) {
        throw new RangeError("a run copy that ends before its last record");
      }
      const take = Math.min(size, held.length);
      const out = held.subarray(0, take);
      held = held.subarray(take);
      return out;
    },
    async length(): Promise<number> {
      return new DataView((await this.exactly(4)).buffer).getUint32(0);
    },
    async close() {
      await it.return?.();
    },
  };
}

/** The chunks of a fetch body, or of any byte stream. */
async function* chunksOf(
  body: ReadableStream<Uint8Array> | AsyncIterable<Uint8Array>,
): AsyncGenerator<Uint8Array> {
  if (Symbol.asyncIterator in body) {
    yield* body as AsyncIterable<Uint8Array>;
    return;
  }
  const reader = (body as ReadableStream<Uint8Array>).getReader();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      yield value;
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
}

/**
 * The run copy of a body {@link encodeRunCopy} wrote, read as it comes: the bundle first, as
 * `bundle` is iterated (its bytes left unread are skipped when `working` starts), then each
 * working file as `working` is iterated (in order, each read or left before the next).
 * Throws, there or as a file is read, when it is not one; a file that leaves the run folder (or
 * goes into `.git`) is refused.
 */
export async function decodeRunCopy(
  body: ReadableStream<Uint8Array> | AsyncIterable<Uint8Array>,
): Promise<RunCopy> {
  const reader = byteReader(chunksOf(body));
  const header = async () => {
    const size = await reader.length();
    if (size > MAX_COPY_HEADER) throw new RangeError("not a run copy: a header too long");
    try {
      return JSON.parse(utf8Decode(await reader.exactly(size))) as Record<string, unknown>;
    } catch (error) {
      if (error instanceof RangeError) throw error;
      throw new RangeError("not a run copy: a header that is no JSON");
    }
  };
  /** A frame reader: the next piece of the frames, undefined once their empty frame was read. */
  const framed = () => {
    // What is left of the frame being read; undefined once the empty frame was.
    let left: number | undefined = 0;
    return async (): Promise<Uint8Array | undefined> => {
      if (left === 0) {
        left = await reader.length();
        if (left > MAX_COPY_FRAME) throw new RangeError("not a run copy: a frame too long");
        if (left === 0) left = undefined;
      }
      if (left === undefined) return undefined;
      const part = await reader.some(left);
      left -= part.length;
      return part;
    };
  };
  /** The bundle's next piece; undefined at its end. */
  let bundleNext: () => Promise<Uint8Array | undefined>;
  try {
    const first = await header();
    if (first.bundle === "frames") {
      bundleNext = framed();
    } else if (typeof first.bundle === "number" && first.bundle >= 0) {
      // A copy of before #410: the bundle's length, then its bytes.
      let left = first.bundle;
      bundleNext = async () => {
        if (left === 0) return undefined;
        const part = await reader.some(left);
        left -= part.length;
        return part;
      };
    } else {
      throw new RangeError("not a run copy: it starts with its bundle");
    }
  } catch (error) {
    await reader.close();
    throw error;
  }
  /** A header read ahead (the first record after the LFS objects), given back once. */
  let peeked: Record<string, unknown> | undefined;
  const nextHeader = async () => {
    const h = peeked ?? (await header());
    peeked = undefined;
    return h;
  };
  /** The frames of the LFS object being read, until they are read to their end. */
  let lfsLeft: (() => Promise<Uint8Array | undefined>) | undefined;
  /** Whether the LFS records were all read (the record after them peeked). */
  let lfsEnded = false;
  /** The LFS records' next object, skipping what is left of the one before; undefined after them. */
  const nextLfs = async (): Promise<{ oid: string; size?: number } | undefined> => {
    if (lfsLeft) while (await lfsLeft());
    lfsLeft = undefined;
    if (lfsEnded) return undefined;
    const record = await nextHeader();
    if (record.lfs === undefined) {
      peeked = record;
      lfsEnded = true;
      return undefined;
    }
    if (typeof record.lfs !== "string" || !/^[0-9a-f]{64}$/.test(record.lfs)) {
      throw new RangeError("not a run copy: an LFS object of no oid");
    }
    if (record.size !== undefined && (typeof record.size !== "number" || record.size < 0)) {
      throw new RangeError("not a run copy: an LFS object of no size");
    }
    lfsLeft = framed();
    return { oid: record.lfs, ...(record.size !== undefined ? { size: record.size } : {}) };
  };
  let bundleRead = false;
  const skipBundle = async () => {
    bundleRead = true;
    while (await bundleNext());
  };
  let lfsRead = false;
  const lfs: AsyncIterable<RunLfsObject> = {
    async *[Symbol.asyncIterator]() {
      if (lfsRead) throw new Error("a run copy's LFS objects are read once");
      lfsRead = true;
      // The bundle's bytes left unread go first.
      await skipBundle();
      for (let object = await nextLfs(); object; object = await nextLfs()) {
        const frames = lfsLeft as () => Promise<Uint8Array | undefined>;
        const content = (async function* () {
          for (let part = await frames(); part; part = await frames()) yield part;
        })();
        yield { ...object, content };
      }
    },
  };
  const bundle: AsyncIterable<Uint8Array> = {
    async *[Symbol.asyncIterator]() {
      if (bundleRead) throw new Error("a run copy's bundle is read once");
      bundleRead = true;
      for (let part = await bundleNext(); part; part = await bundleNext()) yield part;
    },
  };
  async function* working(): AsyncGenerator<RunCopyFile> {
    try {
      // The bundle's bytes and the LFS objects left unread go before the first file.
      await skipBundle();
      lfsRead = true;
      while (await nextLfs());
      for (;;) {
        const record = await nextHeader();
        if (record.end === true) return;
        const path = record.file;
        if (typeof path !== "string") throw new RangeError("not a run copy: a record of no file");
        const parts = path.split("/");
        if (parts.some((part) => part === ".." || part === "") || parts[0] === ".git") {
          throw new RangeError(`a run copy's file ${JSON.stringify(path)} leaves its folder`);
        }
        const next = framed();
        const content = (async function* () {
          for (let part = await next(); part; part = await next()) yield part;
        })();
        yield { path, content };
        // Its bytes left unread go before the next record.
        while (await next());
      }
    } finally {
      await reader.close();
    }
  }
  // Left at any point, even before its first file (a failed unbundle), the copy lets its body
  // go: `return()` on a generator never started would skip its cleanup.
  const files = working();
  const iterator: AsyncIterableIterator<RunCopyFile> = {
    next: () => files.next(),
    async return() {
      try {
        return await files.return(undefined);
      } finally {
        await reader.close();
      }
    },
    [Symbol.asyncIterator]() {
      return iterator;
    },
  };
  return { bundle, lfs, working: iterator };
}

/** Answers `…/<run>/bundle` with a copy of the run (`copy()`), or its refusal. */
export async function serveRunBundle(copy: () => Promise<RunCopy>): Promise<Response> {
  try {
    return new Response(encodeRunCopy(await copy()), {
      headers: { "content-type": "application/octet-stream" },
    });
  } catch (error) {
    return failure(error);
  }
}

/** Answers `…/<alt>/restart`: the original's run and the request from its header, no body. */
export async function serveRunRestart(
  request: Request,
  restart: (run: string, restartRequest: RestartRequest & { runId: string }) => Promise<RunInfo>,
  alt: string,
): Promise<Response> {
  if (await carriesBytes(request)) {
    return failure(
      new RangeError("a restart carries no run copy: the alternative's object fetches it"),
    );
  }
  let asked: RestartRequest & { run?: unknown };
  try {
    asked = JSON.parse(request.headers.get(RESTART_HEADER) ?? "") as typeof asked;
  } catch {
    return failure(new RangeError(`a restart says what in ${RESTART_HEADER}`));
  }
  const { run, ...rest } = (asked ?? {}) as typeof asked;
  if (typeof run !== "string" || !isRunId(run)) {
    return failure(new RangeError("a restart names its original's run id"));
  }
  try {
    return answer({ value: await restart(run, { ...rest, runId: alt }) });
  } catch (error) {
    return failure(error);
  }
}

/** Whether a request's body holds any byte (read no further than its first chunk). */
async function carriesBytes(request: Request): Promise<boolean> {
  if (!request.body) return false;
  const reader = request.body.getReader();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return false;
      if (value?.length) return true;
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
}

/**
 * The copy of `run` from its own object (`object`), as `actor` (`…/<run>/bundle`): what the
 * alternative's object restarts from.
 */
export async function fetchRunCopy(
  object: FetcherLike,
  actorHeaders: (actor: Actor) => Record<string, string>,
  actor: Actor,
  run: string,
  options: RunCopyOptions = {},
): Promise<RunCopy> {
  const response = await object.fetch(
    `https://run-object/runs/${encodeURIComponent(run)}/${RUN_BUNDLE}`,
    {
      method: "POST",
      headers: {
        ...actorHeaders(actor),
        ...(options.bundle === false
          ? {
              [COPY_HEADER]: JSON.stringify({
                bundle: false,
                lfs: options.lfs,
                ...(options.working === false ? { working: false } : {}),
                ...(options.head ? { head: options.head } : {}),
              }),
            }
          : {}),
      },
    },
  );
  if (!response.ok) throw await failureOf(response, "bundle");
  if (!response.body) throw new RangeError("bundle: a run copy with no body");
  return decodeRunCopy(response.body);
}

/**
 * The federation's Restart from here over run objects (`objectOf(run)`: a run's object stub): the
 * alternative's object is asked to restart; it fetches the original's copy itself.
 */
export function restartAcrossObjects(
  objectOf: (run: string) => FetcherLike,
  actorHeaders: (actor: Actor) => Record<string, string>,
) {
  return async (
    actor: Actor,
    run: string,
    { runId, ...request }: RestartRequest & { runId: string },
  ): Promise<RunInfo> => {
    const response = await objectOf(runId).fetch(
      `https://run-object/runs/${encodeURIComponent(runId)}/${RUN_RESTART}`,
      {
        method: "POST",
        headers: { [RESTART_HEADER]: JSON.stringify({ ...request, run }), ...actorHeaders(actor) },
      },
    );
    const body = (await response.json().catch(() => ({}))) as { value?: RunInfo; error?: unknown };
    if (!response.ok || body.error !== undefined || !body.value) {
      throw decodeError(body.error ?? { message: `restart: ${response.status}` });
    }
    return body.value;
  };
}
