// The original waits for its incomplete alternatives (statewalker-fsm#493, ADR 2026-12-21 point
// 3): the contract between an alternative's object and its original's.
//
// - The alternative's object `begin`s before its restart fetches the original (shallowly), and
//   `complete`s once its copy holds the whole history (statewalker-fsm#492), or when the restart
//   failed (`withDependent`).
// - The original's object keeps them in its dependents record (dependents-record.ts). Its
//   archive holds the run through the guard (the history's `DependentsGuard` port): refused with
//   `IncompleteAlternativesError` while the record is not empty; while held, a begin is refused.
// - A begin from a run the object no longer holds (archived) records nothing and answers
//   `archived`: the restart takes the archive's bundle copy (ADR point 4).
// - Before its hold refuses, the original asks each alternative its record names whether it still
//   reads the run's history (`reads`, statewalker-fsm#499): one that does not (it never started,
//   its restart died, its copy is whole, or it was archived) loses its entry. One that cannot be
//   asked keeps it.
//
// The routes, on the original's object, as the alternative's actor (`run.restore` on the
// original, as its bundle):
//
//   PUT    …/<original>/dependents/<alt>   begin     200 {"state": "begun" | "archived"} | 403 | 409
//   DELETE …/<original>/dependents/<alt>   complete  204 | 403 (idempotent)
//
// and on the alternative's object, as the original's owner (`run.read` on the original):
//
//   GET    …/<alt>/reads/<original>         reads     200 {"reads": true | false} | 403
import { readCopyRemote } from "../adapters/vcs/index.ts";
import { AccessDeniedError, type Actor, isRunId, type RunFiles, runFolder } from "../core/index.ts";
import {
  ArchiveRefusedError,
  type DependentsGuard as HistoryDependentsGuard,
  IncompleteAlternativesError,
  readRunRecord,
} from "../history/index.ts";
import type { DependentsRecord } from "./dependents-record.ts";
import type { FetcherLike } from "./directory.ts";
import { decodeError, failure } from "./run-calls.ts";

/** The routes' path segment: `…/<original>/dependents/<alt>`. */
export const RUN_DEPENDENTS = "dependents";

/** The segment before a run's id in the routes' paths (`…/runs/<run>/…`). */
const RUNS_SEGMENT = "runs";

/** The reads route's path segment, on the alternative's object: `…/<alt>/reads/<original>`. */
export const RUN_READS = "reads";

/** What a begin found: recorded, or a run its object no longer holds (take its bundle copy). */
export type BeginState = "begun" | "archived";

/** A begin refused: the original's archive is under way. */
export class BeginRefusedError extends Error {
  constructor(
    readonly run: string,
    readonly alternative: string,
  ) {
    super(`run ${run} is being archived: its alternative ${alternative} cannot begin from it`);
    this.name = "BeginRefusedError";
  }
}

/** The original's side: the history's guard, and the alternatives' begin and complete. */
export type DependentsGuard = HistoryDependentsGuard & {
  begin(run: string, alternative: string): Promise<BeginState>;
  complete(run: string, alternative: string): Promise<void>;
};

export type DependentsGuardOptions = {
  /** Whether the object still holds the run's history (false once it is archived). */
  holds(run: string): Promise<boolean>;
  /**
   * Whether `alternative` still reads `run`'s history, asked of its object before a hold refuses
   * (statewalker-fsm#499): false drops its entry; a throw keeps it. Without it, every entry is kept.
   */
  reads?(run: string, alternative: string): Promise<boolean>;
  now?: () => number;
};

/**
 * The guard of an object's run over its record. Both sides claim before their first await (one
 * object runs one event at a time between awaits): a hold refuses a begin, and a begin whose
 * write is still under way is counted by a hold.
 */
export function dependentsGuard(
  record: DependentsRecord,
  { holds, reads, now = Date.now }: DependentsGuardOptions,
): DependentsGuard {
  /**
   * The alternatives of the record still reading `run`, or that cannot be asked; the others lose
   * their entries. One of `writing` (its begin still being written) is kept unasked.
   */
  const incomplete = async (run: string, writing: Set<string>): Promise<string[]> => {
    const named = (await record.list()).map((dependent) => dependent.alternative);
    if (!reads) return named;
    const kept = await Promise.all(
      named.map(async (alternative) => {
        if (writing.has(alternative)) return alternative;
        if (await reads(run, alternative).catch(() => true)) return alternative;
        await record.remove(alternative);
        return undefined;
      }),
    );
    return kept.filter((alternative) => alternative !== undefined);
  };
  const held = new Set<string>();
  const beginning = new Map<string, Set<string>>();
  return {
    async hold(run) {
      if (held.has(run)) throw new ArchiveRefusedError(run, "its archive is under way");
      held.add(run);
      try {
        // A begin still being written is counted, never asked: its alternative is restarting.
        const writing = new Set(beginning.get(run));
        const pending = new Set(writing);
        for (const alternative of await incomplete(run, writing)) pending.add(alternative);
        if (pending.size) throw new IncompleteAlternativesError(run, [...pending]);
      } catch (error) {
        held.delete(run);
        throw error;
      }
      return () => held.delete(run);
    },
    async begin(run, alternative) {
      if (!isRunId(alternative)) throw new RangeError(`"${alternative}" is not a run id`);
      if (held.has(run)) throw new BeginRefusedError(run, alternative);
      const ongoing = beginning.get(run) ?? new Set<string>();
      beginning.set(run, ongoing.add(alternative));
      try {
        if (!(await holds(run))) return "archived";
        await record.add(alternative, now());
        return "begun";
      } finally {
        ongoing.delete(alternative);
        if (!ongoing.size) beginning.delete(run);
      }
    },
    complete: (_run, alternative) => record.remove(alternative),
  };
}

/** The parts of a dependents route (`…/<original>/dependents/<alt>`), if `path` is one. */
export function dependentsRoute(path: string): { run: string; alternative: string } | undefined {
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  // `runs/` first, as the client builds it: a run named `dependents` keeps its own routes.
  if (parts.length < 4 || parts.at(-4) !== RUNS_SEGMENT) return undefined;
  const [run, segment, alternative] = parts.slice(-3);
  if (segment !== RUN_DEPENDENTS || !run || !alternative) return undefined;
  return { run, alternative };
}

const text = (body: string, status: number) => new Response(body, { status });

/**
 * Serves a dependents route on the original's object; `allowed` checks `run.restore` on the
 * original for the caller.
 */
export async function serveDependents(
  request: Request,
  guard: DependentsGuard,
  allowed: (run: string) => Promise<boolean>,
): Promise<Response> {
  const route = dependentsRoute(new URL(request.url).pathname);
  if (!route) return text("not found", 404);
  const { run, alternative } = route;
  if (!isRunId(run) || !isRunId(alternative)) return text("not a run id", 400);
  if (request.method !== "PUT" && request.method !== "DELETE") return text("PUT or DELETE", 405);
  try {
    if (!(await allowed(run))) throw new AccessDeniedError(`may not run.restore on run ${run}`);
    if (request.method === "DELETE") {
      await guard.complete(run, alternative);
      return new Response(null, { status: 204 });
    }
    const state = await guard.begin(run, alternative);
    return new Response(JSON.stringify({ state }), {
      headers: { "content-type": "application/json" },
    });
  } catch (error) {
    return failure(error);
  }
}

/** The alternative's side: one subrequest to the original's object per begin, per complete. */
export type DependentsClient = {
  begin(actor: Actor, original: string, alternative: string): Promise<BeginState>;
  complete(actor: Actor, original: string, alternative: string): Promise<void>;
};

export function dependentsClient(
  objectOf: (run: string) => FetcherLike,
  actorHeaders: (actor: Actor) => Record<string, string>,
): DependentsClient {
  const call = async (method: string, actor: Actor, original: string, alternative: string) => {
    const url = `https://run-object/${RUNS_SEGMENT}/${encodeURIComponent(original)}/${RUN_DEPENDENTS}/${encodeURIComponent(alternative)}`;
    const response = await objectOf(original).fetch(url, { method, headers: actorHeaders(actor) });
    const body = response.status === 204 ? {} : await response.json().catch(() => ({}));
    if (!response.ok) {
      const { error } = body as { error?: unknown };
      throw decodeError(
        error ?? { message: `dependents ${method} ${original}: ${response.status}` },
      );
    }
    return body as { state?: unknown };
  };
  return {
    async begin(actor, original, alternative) {
      const { state } = await call("PUT", actor, original, alternative);
      if (state !== "begun" && state !== "archived") {
        throw new Error(`the begin from ${original} answered no state`);
      }
      return state;
    },
    async complete(actor, original, alternative) {
      await call("DELETE", actor, original, alternative);
    },
  };
}

/**
 * Restarts `alternative` from `original` held in the original's record: begun first (`restart`
 * gets what the begin found), completed when the restart fails. A completion lost then leaves an
 * entry that holds the original's archive until it is completed.
 */
export async function withDependent<T>(
  client: DependentsClient,
  actor: Actor,
  original: string,
  alternative: string,
  restart: (state: BeginState) => Promise<T>,
): Promise<T> {
  const state = await client.begin(actor, original, alternative);
  try {
    return await restart(state);
  } catch (error) {
    if (state === "begun") {
      await client.complete(actor, original, alternative).catch(() => undefined);
    }
    throw error;
  }
}

/**
 * Whether the alternative's object still reads `original`'s history (statewalker-fsm#499): while
 * its restart is under way, and while it holds its alternative restarted from `original` beside
 * that original's copy still fetched shallowly (its promisor remote the original, partial-copy.ts).
 * An object holding no such alternative (it never started, or its restart died), or holding a
 * whole copy (a bundle's, or a completed one whose completion was lost, statewalker-fsm#513), or
 * none (dropped once the alternative is archived), reads nothing.
 */
export async function readsOriginal(
  files: RunFiles,
  {
    alternative,
    original,
    restarting = false,
  }: {
    alternative: string;
    original: string;
    /** A restart into the alternative's object is under way. */
    restarting?: boolean;
  },
): Promise<boolean> {
  if (restarting) return true;
  const record = await readRunRecord(files, alternative);
  if (record?.alternativeOf?.run !== original) return false;
  return (await readCopyRemote(files, runFolder(original))) !== undefined;
}

/** The parts of a reads route (`…/<alt>/reads/<original>`), if `path` is one. */
export function readsRoute(path: string): { alternative: string; original: string } | undefined {
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  // `runs/` first, as the client builds it: a run named `reads` keeps its own routes.
  if (parts.length < 4 || parts.at(-4) !== RUNS_SEGMENT) return undefined;
  const [alternative, segment, original] = parts.slice(-3);
  if (segment !== RUN_READS || !alternative || !original) return undefined;
  return { alternative, original };
}

/**
 * Serves the reads route on the alternative's object; `allowed` checks `run.read` on the original
 * for the caller (the original's owner).
 */
export async function serveReads(
  request: Request,
  reads: (alternative: string, original: string) => Promise<boolean>,
  allowed: (original: string) => Promise<boolean>,
): Promise<Response> {
  const route = readsRoute(new URL(request.url).pathname);
  if (!route) return text("not found", 404);
  const { alternative, original } = route;
  if (!isRunId(alternative) || !isRunId(original)) return text("not a run id", 400);
  if (request.method !== "GET") return text("GET", 405);
  try {
    if (!(await allowed(original)))
      throw new AccessDeniedError(`may not run.read on run ${original}`);
    return new Response(JSON.stringify({ reads: await reads(alternative, original) }), {
      headers: { "content-type": "application/json" },
    });
  } catch (error) {
    return failure(error);
  }
}

/** The original's side of the reads route: one subrequest to the alternative's object. */
export type ReadsClient = {
  reads(actor: Actor, alternative: string, original: string): Promise<boolean>;
};

export function readsClient(
  objectOf: (run: string) => FetcherLike,
  actorHeaders: (actor: Actor) => Record<string, string>,
): ReadsClient {
  return {
    async reads(actor, alternative, original) {
      const url = `https://run-object/${RUNS_SEGMENT}/${encodeURIComponent(alternative)}/${RUN_READS}/${encodeURIComponent(original)}`;
      const response = await objectOf(alternative).fetch(url, {
        method: "GET",
        headers: actorHeaders(actor),
      });
      const body = (await response.json().catch(() => ({}))) as {
        reads?: unknown;
        error?: unknown;
      };
      if (!response.ok) {
        throw decodeError(
          body.error ?? { message: `reads ${alternative} of ${original}: ${response.status}` },
        );
      }
      if (typeof body.reads !== "boolean") {
        throw new Error(`the alternative ${alternative} answered no reads`);
      }
      return body.reads;
    },
  };
}
