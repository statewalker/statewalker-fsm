# Numbered examples and demo applications

The repository has eleven numbered tutorials in `apps/examples/`, which run from the object model to delta strategies. Demo applications are in `apps/demos/` and benchmarks are in `apps/benchmarks/`. Before running anything, follow [Getting started](getting-started.md) for the basic setup.

All eleven tutorial packages are private, use `"type": "module"`, and share the same base scripts: `start` runs `tsx src/main.ts`, and `typecheck` runs `tsc --noEmit`.

## Running a tutorial

Package names follow the pattern `@statewalker/vcs-example-NN-<name>`. Run a tutorial with `pnpm --filter` and its package name:

```
pnpm --filter @statewalker/vcs-example-01-quick-start start
```

Some tutorials also provide `step:NN` scripts, which run one topic at a time. Where these exist, run them with `pnpm --filter @statewalker/<package-name> step:NN`.

## The tutorial progression

Work through the tutorials in order. Each step builds on the APIs of the previous one.

1. **01 `01-quick-start`**: Get running in five minutes with VCS. It is the object-model loop in one file and uses `@statewalker/vcs-core`. It has no `step:NN` scripts.
2. **02 `02-porcelain-commands`**: A complete Git workflow with the Commands API. It uses the porcelain `Git` facade over an in-memory working copy, with one `step:NN` script per topic from `step:01` to `step:08`.
3. **03 `03-object-model`**: Git's internal object model (blobs, trees, commits, tags), with `step:01` to `step:05`.
4. **04 `04-branching-merging`**: Branch operations and merge strategies, with `step:01` to `step:07`. For example, `step:04` runs the merge topic and `step:07` runs the rebase concepts topic.
5. **05 `05-history-operations`**: Repository history through log, diff, blame and ancestry, with `step:01` to `step:05`.
6. **06 `06-internal-storage`**: Low-level object and pack operations. It works on a real `.git` directory. Its steps run as `tsx src/main.ts --step=NN` rather than as `step:NN` scripts, for `NN` from 01 to 05.
7. **07 `07-staging-checkout`**: Working directory and staging area operations. Staging is accessed at `workingCopy.checkout.staging`. It has `step:01` to `step:07`.
8. **08 `08-transport-basics`**: Clone, fetch and push. It uses the HTTP smart protocol against `octocat/Hello-World` (`lsRemote`, clone, fetch). It has no `step:NN` scripts.
9. **09 `09-repository-facade`**: Serving a repository over a transport. It builds a `RepositoryFacade` and serves it over `MessageChannel` using `serveOverPort`, `serveOverDuplex`, `messagePortDuplex` and `fetchOverDuplex`. It has no `step:NN` scripts.
10. **10 `10-custom-storage`**: Storage backends built from components. It covers `createMemoryHistory()`, `createHistoryFromComponents()` and `createHistoryFromStores()`. It has no `step:NN` scripts.
11. **11 `11-delta-strategies`**: Storage optimization with `DeltaApi`, batch repacking, and `createDeltaRanges`, `createDelta` and `applyDelta` from `@statewalker/vcs-utils/diff`. It has no `step:NN` scripts.

Tutorials 01, 08, 09, 10 and 11 run only through `start`.

## Demo applications

Run Node demos with `start`:

- `git-workflow-complete`: `pnpm --filter @statewalker/vcs-demo-git-workflow-complete start`
- `http-server-scratch`: `pnpm --filter @statewalker/vcs-demo-http-server-scratch start`. It listens on port 8080 by default; use `start --port 9000` to change the port. It also has `server` and `client` scripts.
- `lfs-download-huggingface`: `pnpm --filter @statewalker/vcs-demo-lfs-huggingface start`
- `xet-transfer-huggingface`: `pnpm --filter @statewalker/vcs-demo-xet-huggingface start`

Run browser demos with `dev` instead of `start`:

- `browser-vcs-app`: `pnpm --filter @statewalker/vcs-demo-browser-app dev`
- `livekit-p2p-sync`: `pnpm --filter @statewalker/vcs-demo-livekit-p2p-sync dev`. It needs a LiveKit server, for example one started with `livekit-server --dev`.
- `offline-first-pwa`: `pnpm --filter @statewalker/vcs-demo-offline-pwa dev`. Offline use requires the `build` and `preview` scripts.
- `vcs-webrtc-sync`: `pnpm --filter @statewalker/vcs-demo-webrtc-sync dev`. The demo never calls `servePeer()`, so push and fetch fail.
- `versioned-documents`: `pnpm --filter @statewalker/vcs-demo-versioned-documents dev`
- `webrtc-p2p-sync`: `pnpm --filter @statewalker/vcs-demo-webrtc-p2p-sync dev`

`git-cli-sandbox` is marked as stale and unmaintained. The documentation says it is not updated with the library and that its test failures are ignored. Its run command is `pnpm --filter @statewalker/vcs-demo-git-cli-sandbox start`. For the sandbox, see [The vcs-git command-line sandbox](commands-vcs-git.md).

## Benchmarks

Run benchmarks with `start`:

- `delta-compression`: `pnpm --filter @statewalker/vcs-benchmark-delta-compression start`
- `pack-operations`: `pnpm --filter @statewalker/vcs-benchmark-pack-operations start`
- `real-repo-perf`: `pnpm --filter @statewalker/vcs-benchmark-real-repo-perf start`

For the scripts shared by the repository, see [Repository scripts and quality commands](commands-pnpm-scripts.md).

## Sources

- `docs/example-applications.md`
- `apps/examples/01-quick-start/package.json`
- `apps/examples/02-porcelain-commands/package.json`
- `apps/examples/03-object-model/package.json`
- `apps/examples/04-branching-merging/package.json`
- `apps/examples/05-history-operations/package.json`
- `apps/examples/06-internal-storage/package.json`
- `apps/examples/07-staging-checkout/package.json`
- `apps/examples/08-transport-basics/package.json`
- `apps/examples/09-repository-facade/package.json`
- `apps/examples/10-custom-storage/package.json`
- `apps/examples/11-delta-strategies/package.json`
