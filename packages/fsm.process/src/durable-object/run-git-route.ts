// The git route of a run object (statewalker-fsm#490), the one definition of its path and its
// protocol, imported by the object that serves it and the one that fetches from it (Restart from
// here across objects, statewalker-fsm#415 option B):
//
//   GET  …/<run>/git/info/refs?service=git-upload-pack   git protocol v2 (`Git-Protocol:
//   POST …/<run>/git/git-upload-pack                     version=2`), upload-pack only: `ls-refs`,
//                                                        `fetch` with `shallow`/`deepen` and the
//                                                        `blob:none` filter, objects by id
//
//   GET  …/<run>/point?at=<stamp>                       where a restart at the stamp branches
//                                                        from (statewalker-fsm#491): 200
//                                                        {"value": RestartPoint}
//   GET  …/<run>/lfs                                     the run's LFS objects, for a copy
//                                                        completing (statewalker-fsm#492): 200
//                                                        {"value": [{"oid", "size"}, …]}
//
// next to `…/<run>/bundle` (run-calls.ts), checked for `run.restore` as the bundle is. The run's
// branch is served as `main`. Receive-pack is refused (403): nothing is pushed into a run. An
// archived run's object refuses the route (409 ArchivedRunError): its run is copied from its
// bundle then. A refusal's body is the engine API's error (`failure`).
import { AccessDeniedError, type Actor, type Engine, runFolder } from "../core/index.ts";
import { type RestartPoint, UnknownRunError } from "../debug/index.ts";
import { ArchivedRunError, type RunVcs, readIndexEntry } from "../history/index.ts";
import type { FetcherLike } from "./directory.ts";
import { failure, failureOf } from "./run-calls.ts";

/** The action of a run object's path its run repository is served at: `…/<run>/git/…`. */
export const RUN_GIT = "git";

/** What the route speaks: git protocol v2, upload-pack, and the filter of a partial fetch. */
export const RUN_GIT_PROTOCOL = {
  version: 2,
  filter: "blob:none",
} as const;

/** The repository URL of `run`'s object, as a git client opens it (no trailing slash). */
export const runGitUrl = (run: string) =>
  `https://run-object/runs/${encodeURIComponent(run)}/${RUN_GIT}`;

/** The smart-HTTP paths below `…/<run>/git/` a git client asks for. */
const GIT_PATHS = [["info", "refs"], ["git-upload-pack"], ["git-receive-pack"]];

/**
 * The run and the path below `git/` of a run object's request path, split in decoded parts
 * (`[…, <run>, "git", "info", "refs"]` gives `{run, rest: "info/refs"}`); undefined for a path of
 * another route. Matched from the end, as the object's other actions are (a host may prefix it).
 */
export function runGitPath(parts: readonly string[]): { run: string; rest: string } | undefined {
  for (const tail of GIT_PATHS) {
    const at = parts.length - tail.length - 1;
    if (at < 1 || parts[at] !== RUN_GIT) continue;
    if (tail.every((part, i) => parts[at + 1 + i] === part)) {
      return { run: parts[at - 1], rest: tail.join("/") };
    }
  }
  return undefined;
}

/**
 * Answers a request of `run`'s git route for `actor`: refused when the run is unknown (404), when
 * `actor` may not `run.restore` it (403), when it is archived (409); otherwise the vcs layer's
 * upload-pack answers it.
 */
export async function serveRunGit(
  request: Request,
  { engine, vcs, actor, run }: { engine: Engine; vcs: RunVcs; actor: Actor; run: string },
): Promise<Response> {
  try {
    if (!vcs.uploadPack) throw new Error("this vcs serves no run repository over git");
    const files = engine.ports.runStore.files;
    const entry = await readIndexEntry(files, run);
    const folder = runFolder(run);
    const present = entry ? await files.exists(folder) : false;
    if (!entry || (!present && !entry.archived)) throw new UnknownRunError(run);
    if (!(await engine.allowed(actor, "run.restore", { run, process: entry.process }))) {
      throw new AccessDeniedError(`${actor.kind}:${actor.id} may not run.restore on run ${run}`);
    }
    if (!present && entry.archived) throw new ArchivedRunError(run, entry.archived.path);
    return await vcs.uploadPack(files, folder, request, { filters: [RUN_GIT_PROTOCOL.filter] });
  } catch (error) {
    return failure(error);
  }
}

/** The action of a run object's path a restart's point is resolved at: `…/<run>/point`. */
export const RUN_POINT = "point";

const pointUrl = (run: string, at: string) =>
  `https://run-object/runs/${encodeURIComponent(run)}/${RUN_POINT}?at=${encodeURIComponent(at)}`;

/** Answers `…/<run>/point?at=` with `point(at)`, or with its refusal. */
export const serveRunPoint = (request: Request, point: (at: string) => Promise<RestartPoint>) =>
  serveRunValue(request, () => point(new URL(request.url).searchParams.get("at") ?? ""));

/** Where a restart of `run` at `at` branches from, asked of its object (as `headers`' actor). */
export async function fetchRestartPoint(
  object: FetcherLike,
  headers: Record<string, string>,
  run: string,
  at: string,
): Promise<RestartPoint> {
  const response = await object.fetch(pointUrl(run, at), { headers });
  if (!response.ok) throw await failureOf(response, "point");
  const { value } = (await response.json()) as { value?: RestartPoint };
  if (!value || typeof value.head !== "string" || !Number.isInteger(value.depth)) {
    throw new Error(`point: ${run} answered no point`);
  }
  return value;
}

/** The action of a run object's path its LFS objects are listed at: `…/<run>/lfs`. */
export const RUN_LFS = "lfs";

/** Answers `GET …/<run>/<action>` with `value()` as JSON, or with its refusal. */
export async function serveRunValue(
  request: Request,
  value: () => Promise<unknown>,
): Promise<Response> {
  if (request.method !== "GET") return failure(new RangeError("GET it"));
  try {
    return new Response(JSON.stringify({ value: await value() }), {
      headers: { "content-type": "application/json" },
    });
  } catch (error) {
    return failure(error);
  }
}

/** The LFS objects of `run`, asked of its object (as `headers`' actor). */
export async function fetchLfsList(
  object: FetcherLike,
  headers: Record<string, string>,
  run: string,
): Promise<Array<{ oid: string; size: number }>> {
  const response = await object.fetch(
    `https://run-object/runs/${encodeURIComponent(run)}/${RUN_LFS}`,
    { headers },
  );
  if (!response.ok) throw await failureOf(response, "lfs");
  const { value } = (await response.json()) as { value?: unknown };
  if (!Array.isArray(value)) throw new Error(`lfs: ${run} answered no list`);
  return value as Array<{ oid: string; size: number }>;
}
