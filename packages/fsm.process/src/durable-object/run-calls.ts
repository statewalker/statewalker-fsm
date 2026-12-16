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
// A copy of a run (debug's `RunCopy`) is one line of JSON, {"bundle": <bytes>, "files":
// [[<path>, <bytes>], …]}, then the bundle's bytes, then each working file's, in that order.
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
  type RunInfo,
} from "../debug/index.ts";
import type { FetcherLike } from "./directory.ts";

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
function decodeError(encoded: unknown): Error {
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

/** A run copy as one body: its manifest line, the bundle, then the working files. */
export function encodeRunCopy(copy: RunCopy): Uint8Array<ArrayBuffer> {
  const manifest = encoder.encode(
    `${JSON.stringify({
      bundle: copy.bundle.length,
      files: copy.working.map(({ path, content }) => [path, content.length]),
    })}\n`,
  );
  const parts = [manifest, copy.bundle, ...copy.working.map((f) => f.content)];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** The run copy of a body {@link encodeRunCopy} wrote; throws when it is not one. */
export function decodeRunCopy(bytes: Uint8Array): RunCopy {
  const end = bytes.indexOf(10);
  if (end < 0) throw new RangeError("a run copy starts with its manifest line");
  const manifest = JSON.parse(utf8Decode(bytes.subarray(0, end))) as {
    bundle?: unknown;
    files?: unknown;
  };
  const files = manifest.files;
  if (
    typeof manifest.bundle !== "number" ||
    !Array.isArray(files) ||
    !files.every((f) => Array.isArray(f) && typeof f[0] === "string" && typeof f[1] === "number")
  ) {
    throw new RangeError("not a run copy's manifest");
  }
  let at = end + 1;
  const take = (size: number) => {
    if (at + size > bytes.length) throw new RangeError("a run copy shorter than its manifest");
    // Copied out: the pack reader reads its buffer from the start, not a view's offset.
    const part = bytes.slice(at, at + size);
    at += size;
    return part;
  };
  const bundle = take(manifest.bundle);
  const working = (files as Array<[string, number]>).map(([path, size]) => {
    const parts = path.split("/");
    if (parts.some((part) => part === ".." || part === "") || parts[0] === ".git") {
      throw new RangeError(`a run copy's file ${JSON.stringify(path)} leaves its folder`);
    }
    return { path, content: take(size) };
  });
  return { bundle, working };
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
): Promise<RunCopy> {
  const response = await object.fetch(
    `https://run-object/runs/${encodeURIComponent(run)}/${RUN_BUNDLE}`,
    { method: "POST", headers: actorHeaders(actor) },
  );
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: unknown };
    throw decodeError(body.error ?? { message: `bundle: ${response.status}` });
  }
  return decodeRunCopy(new Uint8Array(await response.arrayBuffer()));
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
