// Restart from here across objects, shallowly (statewalker-fsm#491; ADR
// docs/adr/2026-12-21-restart-across-objects-shallow-fetch.md, option B). In the alternative's
// object, in one event:
//   1. the point, resolved on the original's side (`…/<run>/point`): the step, the head, the
//      parent commit, how far down main it is, and the LFS objects the restart reads;
//   2. main fetched shallowly down to the parent, without blobs, over the original's git route
//      (`…/<run>/git`), the original kept as the copy's promisor remote;
//   3. one prefetch of the head's and the parent's blobs (the checkout and the restart read them);
//   4. the LFS objects of the point, by oid, and the working files (`…/<run>/bundle` without its
//      bundle), then main's head checked out.
// An archived original has no repository to fetch from: its bundle copy is taken (ADR point 4).
// Later reads of what the copy lacks fetch it from the original (`remoteFetch`).
import { type Actor, type Engine, runFolder } from "../core/index.ts";
import type { ShallowCopy } from "../debug/index.ts";
import type { RunVcs } from "../history/index.ts";
import type { FetcherLike } from "./directory.ts";
import { fetchRunCopy } from "./run-calls.ts";
import { fetchRestartPoint, RUN_GIT_PROTOCOL, runGitPath, runGitUrl } from "./run-git-route.ts";

/** A run object as a git client's `fetch`: each request sent to `object` with `headers`. */
export function objectFetch(
  object: FetcherLike,
  headers: () => Record<string, string>,
): (request: Request) => Promise<Response> {
  return async (request) => {
    const merged = new Headers(request.headers);
    for (const [key, value] of Object.entries(headers())) merged.set(key, value);
    const body = request.body ? new Uint8Array(await request.arrayBuffer()) : undefined;
    return object.fetch(request.url, {
      method: request.method,
      headers: merged,
      ...(body ? { body } : {}),
    });
  };
}

/** The run whose git route `url` is (`runGitUrl`'s), or undefined. */
export function runOfGitUrl(url: string): string | undefined {
  const parts = new URL(`${url}/info/refs`).pathname
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent);
  return runGitPath(parts)?.run;
}

/** What the shallow copy is made with: the object's run store and vcs, and the other objects. */
export type ShallowRestartOptions = {
  engine: Engine;
  vcs: RunVcs;
  objectOf: (run: string) => FetcherLike;
  actorHeaders: (actor: Actor) => Record<string, string>;
};

/** The shallow copy of Restart from here, in the alternative's object. */
export function shallowRestartCopy({
  engine,
  vcs,
  objectOf,
  actorHeaders,
}: ShallowRestartOptions): ShallowCopy {
  return async (actor, run, at) => {
    if (!vcs.fetchShallow || !vcs.checkOut) return false;
    const files = engine.ports.runStore.files;
    const object = objectOf(run);
    const headers = actorHeaders(actor);
    const folder = runFolder(run);
    let point: Awaited<ReturnType<typeof fetchRestartPoint>> | undefined;
    // A running original that commits between the point and the fetch moves its main: the point
    // is asked again once, then the bundle copy is taken (it is read at one moment).
    for (let tries = 0; !point; tries++) {
      try {
        point = await fetchRestartPoint(object, headers, run, at);
      } catch (error) {
        if ((error as Error).name === "ArchivedRunError") return false;
        throw error;
      }
      try {
        await vcs.fetchShallow(files, folder, {
          url: runGitUrl(run),
          fetch: objectFetch(object, () => headers),
          head: point.head,
          depth: point.depth,
          filter: RUN_GIT_PROTOCOL.filter,
        });
      } catch (error) {
        if ((error as Error).name !== "OriginalMovedError") throw error;
        await files.remove(folder).catch(() => false);
        if (tries > 0) return false;
        point = undefined;
      }
    }
    // The working files its head (checked out below) lacks (statewalker-fsm#489).
    const copy = await fetchRunCopy(object, actorHeaders, actor, run, {
      bundle: false,
      lfs: point.lfs,
      head: point.head,
    });
    const working = copy.working[Symbol.asyncIterator]();
    try {
      for await (const _ of copy.bundle) {
        // a shallow copy's carries none
      }
      await vcs.checkOut(files, folder, copy.lfs ?? []);
      for (let next = await working.next(); !next.done; next = await working.next()) {
        await files.write(`${folder}/${next.value.path}`, next.value.content);
      }
    } finally {
      await working.return?.();
    }
    return true;
  };
}

/**
 * The original's record of its incomplete alternatives (statewalker-fsm#493), as #501 defines its
 * calls; a stand-in that records nothing until #501 merges.
 */
export type DependentsClient = {
  begin(actor: Actor, original: string, alt: string): Promise<"begun" | "archived">;
  complete(actor: Actor, original: string, alt: string): Promise<void>;
};
export const noDependents: DependentsClient = {
  begin: async () => "begun",
  complete: async () => {},
};

/** `restart(state)` within the original's record of `alt`: cleared again when it fails. */
export async function withDependent<T>(
  client: DependentsClient,
  actor: Actor,
  original: string,
  alt: string,
  restart: (state: "begun" | "archived") => Promise<T>,
): Promise<T> {
  const state = await client.begin(actor, original, alt);
  try {
    return await restart(state);
  } catch (error) {
    if (state === "begun") await client.complete(actor, original, alt).catch(() => {});
    throw error;
  }
}
