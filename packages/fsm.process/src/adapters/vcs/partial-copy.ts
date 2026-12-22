// The state of a run repository copied shallowly from another object (statewalker-fsm#491, ADR
// 2026-12-21-restart-across-objects-shallow-fetch), read and written only here. It is git's own:
//
//   .git/shallow                         the commits whose parents are absent (git's shallow file,
//                                        written by the fetch through the ref store)
//   .git/config [remote "original"]      url = <the original's git route>
//                                        promisor = true
//                                        partialclonefilter = blob:none
//
// so native git reads the copy as a shallow partial clone whose promisor remote is the original.
// A repository opened with this remote fetches what it lacks from it (`promisorFetcher`), each
// fetch one by-id request over the git route.
import {
  type GitObjects,
  type History,
  historyWithoutLazyFetch,
  PromisorFetchError,
  type PromisorFetcher,
} from "@statewalker/vcs-core";
import { configFilesApiOf, GitWorkingCopyConfig } from "@statewalker/vcs-store-files";
import {
  createRepositoryFacade,
  fetchPromisedObjects,
  openHttpConnection,
} from "@statewalker/vcs-transport";
import type { RunFiles } from "../../history/index.ts";
import { scopedFiles } from "./webrun-vcs.ts";

/** The name of the copy's promisor remote in its config. */
const REMOTE = "original";
const KEY = (name: string) => `remote.${REMOTE}.${name}`;

/** Where a copy fetches what it lacks: the original's git route, and the filter it was made with. */
export type CopyRemote = { url: string; filter?: string };

/** A fetch over the git route of `url` (the host's request to the original's object). */
export type RemoteFetch = (url: string) => (request: Request) => Promise<Response>;

const configOf = async (files: RunFiles, repoDir: string) => {
  const config = new GitWorkingCopyConfig(
    configFilesApiOf(scopedFiles(files, repoDir)),
    ".git/config",
  );
  await config.load();
  return config;
};

/** Marks the repository of `repoDir` as a copy whose promisor remote is `remote`. */
export async function writeCopyRemote(files: RunFiles, repoDir: string, remote: CopyRemote) {
  const config = await configOf(files, repoDir);
  config.set(KEY("url"), remote.url);
  config.set(KEY("promisor"), true);
  if (remote.filter) config.set(KEY("partialclonefilter"), remote.filter);
  await config.save();
}

/** The copy is complete (statewalker-fsm#492): its promisor remote leaves its config. */
export async function clearCopyRemote(files: RunFiles, repoDir: string) {
  const config = await configOf(files, repoDir);
  for (const name of ["url", "promisor", "partialclonefilter"]) config.unset(KEY(name));
  await config.save();
}

/** The copy's promisor remote; undefined for a repository that is complete (or never was a copy). */
export async function readCopyRemote(
  files: RunFiles,
  repoDir: string,
): Promise<CopyRemote | undefined> {
  if (!(await files.exists(`/${repoDir.replace(/^\/+|\/+$/g, "")}/.git/config`))) return undefined;
  const config = await configOf(files, repoDir);
  const url = config.get(KEY("url"));
  const promisor = config.get(KEY("promisor"));
  if (typeof url !== "string" || !(promisor === true || promisor === "true")) return undefined;
  const filter = config.get(KEY("partialclonefilter"));
  return { url, ...(typeof filter === "string" ? { filter } : {}) };
}

/**
 * A copy's original could not be reached for an object the copy lacks (statewalker-fsm#494):
 * never read as a history that ends there. A `PromisorFetchError` (git's `could not fetch`), so
 * the object store passes it through, naming the original's git route.
 */
export class OriginalUnreachableError extends PromisorFetchError {
  constructor(
    readonly original: string,
    objectId: string,
    readonly reason?: unknown,
  ) {
    super(objectId);
    this.name = "OriginalUnreachableError";
    this.message = `the original ${original} could not be reached for ${objectId}: ${
      (reason as Error)?.message ?? String(reason)
    }`;
  }
}

/**
 * The fetcher of a copy's absent objects: one by-id fetch from its promisor remote per batch, over
 * `fetchImpl`. A batch it cannot fetch throws `OriginalUnreachableError`.
 */
export function promisorFetcher(
  backend: { history: History; objects: GitObjects },
  remote: CopyRemote,
  fetchImpl: (request: Request) => Promise<Response>,
): PromisorFetcher {
  return {
    hasPromisorRemote: () => true,
    async fetch(ids) {
      try {
        const connection = await openHttpConnection({
          url: remote.url,
          fetchImpl,
          protocolVersion: 2,
        });
        try {
          await fetchPromisedObjects(connection, {
            repository: createRepositoryFacade({
              history: historyWithoutLazyFetch(backend.history),
              hasPromisorRemote: () => true,
            }),
            ids,
            ...(remote.filter ? { filter: remote.filter } : {}),
          });
        } finally {
          await connection.close();
        }
        return [];
      } catch (error) {
        throw new OriginalUnreachableError(remote.url, ids[0] ?? "", error);
      }
    },
  };
}

/** Installs the fetcher of `repoDir`'s promisor remote on `backend`, when it is a copy. */
export async function installCopyFetcher(
  files: RunFiles,
  repoDir: string,
  backend: { history: History; objects: GitObjects },
  remoteFetch: RemoteFetch | undefined,
): Promise<CopyRemote | undefined> {
  if (!remoteFetch || !backend.objects.promisor) return undefined;
  const remote = await readCopyRemote(files, repoDir);
  if (!remote) return undefined;
  backend.objects.promisor.setFetcher(promisorFetcher(backend, remote, remoteFetch(remote.url)));
  return remote;
}
