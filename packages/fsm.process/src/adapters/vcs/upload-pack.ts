// A run repository served over git's smart HTTP, protocol v2 upload-pack only
// (statewalker-fsm#490): what another object fetches a run's history with, shallowly and without
// blobs (`blob:none`), then by id. vcs-transport speaks the protocol; this module chooses what it
// serves. Only `main` is advertised: of an alternative's run folder (a linked worktree), its
// branch, as `main`, as its bundle carries it (bundle.ts). Never receive-pack: nothing is pushed
// into a run repository. Never protocol v0: its advertisement is not what a client of a run
// repository speaks. Objects are served by id as git's v2 upload-pack serves them (any it has).
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import {
  createRepositoryFacade,
  fetchRequestToHttpRequest,
  type HttpServerOptions,
  handleInfoRefsV2,
  handleUploadPackV2,
  httpResponseToFetchResponse,
  isProtocolV2Request,
  type RefStore,
} from "@statewalker/vcs-transport";
import type { RunFiles, UploadPackProtocol } from "../../history/index.ts";
import { DEFAULT_BRANCH_REF } from "./default-branch.ts";
import { backendMemoryOptions, type VcsMemoryProfile } from "./memory.ts";
import { scopedFiles } from "./webrun-vcs.ts";
import { readWorktreeLink } from "./worktree-link.ts";

const text = (status: number, message: string) =>
  new Response(message, { status, headers: { "content-type": "text/plain" } });

/** vcs-transport's server options for `protocol`: v2, and only its filters. */
function serverOptions(protocol: UploadPackProtocol): HttpServerOptions {
  return {
    protocolV2: true,
    // The sizes of absent blobs, which a copy completing asks to keep its slices bounded (#492).
    advertiseObjectInfo: true,
    uploadPackFilter: {
      allowFilter: protocol.filters.length > 0,
      allowByDefault: false,
      choices: Object.fromEntries(protocol.filters.map((filter) => [filter, true])),
    },
  };
}

/** The refs served: `main` (and `HEAD` naming it) at `head`, read-only. */
function mainOnly(head: string): RefStore {
  const refused = async () => {
    throw new Error("a served run repository is read-only");
  };
  return {
    get: async (name) => (name === DEFAULT_BRANCH_REF || name === "HEAD" ? head : undefined),
    update: refused,
    listAll: async () => [[DEFAULT_BRANCH_REF, head]],
    getSymrefTarget: async (name) => (name === "HEAD" ? DEFAULT_BRANCH_REF : undefined),
  };
}

/**
 * Answers one smart-HTTP request of git's protocol v2 for the run repository of `dir`: `GET
 * …/info/refs?service=git-upload-pack` (the capabilities) and `POST …/git-upload-pack` (`ls-refs`,
 * `fetch`). 404 to any other path, 403 to receive-pack, 400 to a request without `Git-Protocol:
 * version=2`; 404 when `dir` has no commit on its branch. `memory` bounds the repository's pack
 * reads (statewalker-fsm#412); the pack served is written under vcs-transport's own limits.
 */
export async function serveUploadPack(
  files: RunFiles,
  dir: string,
  request: Request,
  protocol: UploadPackProtocol,
  memory?: VcsMemoryProfile,
): Promise<Response> {
  const url = new URL(request.url);
  const service = url.searchParams.get("service");
  const infoRefs = request.method === "GET" && url.pathname.endsWith("/info/refs");
  if (service === "git-receive-pack" || url.pathname.endsWith("/git-receive-pack")) {
    return text(403, "a run repository is served for upload-pack only");
  }
  const uploadPack = request.method === "POST" && url.pathname.endsWith("/git-upload-pack");
  if (!(infoRefs && service === "git-upload-pack") && !uploadPack) return text(404, "not found");
  const http = fetchRequestToHttpRequest(request);
  if (!isProtocolV2Request(http)) return text(400, "a run repository speaks git protocol v2 only");
  const link = await readWorktreeLink(files, dir);
  const repoDir = link?.repoDir ?? dir;
  const backend = await createGitFilesBackend({
    files: scopedFiles(files, repoDir),
    create: false,
    logAllRefUpdates: false,
    ...backendMemoryOptions(memory),
  });
  const branch = link ? `refs/heads/${link.branch}` : DEFAULT_BRANCH_REF;
  const head = (await backend.history.refs.resolve(branch))?.objectId;
  if (!head) return text(404, `${dir} has no commit on its branch`);
  const repository = createRepositoryFacade({ history: backend.history });
  const options = serverOptions(protocol);
  if (infoRefs) return httpResponseToFetchResponse(handleInfoRefsV2(options, repository));
  return httpResponseToFetchResponse(
    await handleUploadPackV2(http, repository, mainOnly(head), options),
  );
}
