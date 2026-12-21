# statewalker-fsm#415 prototype "partial": partial clone, blobs lazy

Branch `proto/415-partial` (pushed), head `a1b84c4`, worktree `/home/user/proto415-partial`. Throwaway code, never to be merged.

## What I built

- **Catalog bump:** `vcs-commands` 0.23.1, `vcs-core` 0.19.1, `vcs-store-files` 0.20.1, `vcs-transport-lfs` 0.16.0, plus a new dependency `vcs-transport` 0.22.1. fsm.process typechecks, and `test/adapters` and `test/debug` pass (223 tests).
  - I dropped the `@statewalker/cellb` dev dependency on the branch: its git pin got a 403 from codeload.
  - I revived the explorer app from `0ab6568^`.
- **`packages/fsm.process/src/adapters/vcs/partial.ts`:**
  - `serveRunGit`: the run repository over smart HTTP protocol v2. It uses vcs-transport's `handleInfoRefsV2` / `handleUploadPackV2` with `uploadPackFilter: { allowFilter: true }`.
  - I did not use `servedRepositoryOf` / `serveGitService`. They take an `OpenedRepository` from vcs-working-tree, and fsm opens its repositories with a bare `createGitFilesBackend`. They also serve a duplex, while a Durable Object is reached by stateless `fetch`. The upload-pack v2 state machine is the same one.
  - `serveRunLfs`: serves one LFS object by oid.
  - `partialClone`: vcs-transport `fetch` of `+refs/heads/*` with `filter: "blob:none"`, kept as a promisor pack, plus a marker file `.git/fsm-promisor.json`.
  - `absentBlobsOf` and `prefetchBlobs`: one `fetchPromisedObjects` by id.
  - `attachPromisor`: every backend the vcs opens on a marked repository installs a `PromisorFetcher`, so each absent read becomes one fetch from the original.
  - `lazyLfs`: an LFS store that fetches a missing oid from the original's LFS route.
  - Counters.
- **`webrun-vcs.ts` and `bundle.ts`:**
  - New `VcsOptions.remote`.
  - The fetcher and the lazy LFS store are installed in `repository()`.
  - `writeBundle` of a partial clone (the alternative's archive) backfills first: the absent reachable blobs in batches of 2,000, and the LFS oids its trees point to.
- **`run-object.ts`:**
  - New routes `…/runs/<run>/git/{info/refs,git-upload-pack}` and `…/runs/<run>/lfs/<oid>`, checked with `run.restore` as the bundle route is.
  - `x-run-copy: working` on `RUN_BUNDLE` returns the working files with an empty bundle.
  - `remoteOf`: the original's stub, with the restoring actor stored in the marker.
- **`restart-across.ts`, `restartFromPartial`:**
  1. Working files as today (one subrequest, read to its end).
  2. The partial clone.
  3. The engine's real point: the last step at or before `at`, read through `api.history`.
  4. Eager blobs: the parent commit's whole tree plus head's `run.json`, in one fetch by id.
  5. `api.restartFrom`.
  - If the clone gets a 404 (an archived original), it falls back to the bundle copy.
  - Mode switch: `globalThis.__proto415Mode`, set by a banner (`PROTO415_MODE`) or by `/__proto415/mode`.
- **Functional check:** `PROTO415_MODE=partial pnpm vitest --config vitest.workerd.config.ts test/workerd/federation.workerd.test.ts` passes 12/12, and the partial path really ran. That suite covers paused restarts, refusals, archiving an alternative (backfill) and restarting from an archived original (fallback).
- **Harness:**
  - `apps/fsm-process-explorer/test/scale/proto415.scale.ts`: lean, no browser. Miniflare with the seed runs host, the engine API over WebSocket, the inspector heap sampler, RSS, and workerd CPU from `/proc`.
  - `q1-415.scale.ts`: in Node, in process, for the Q1 ratios.
  - `seed-runs-host.ts` gains the routes `/__proto415/{mode,stats,store,down}`.
  - `seed.ts` takes `commitEntries`.
  - Raw JSON lines are in `test/scale/p415-results/`; `p415-sum.py` summarizes them.

## Q1: how much of the pack is commits and trees

Node, `q1-415.scale.ts`.

| Shape | Commits | Whole pack (bundle) | blob:none pack (commits+trees) | Share | Eager blobs, restart at mid-run |
|---|---|---|---|---|---|
| Big files: 8×640 KiB | 3 | 5.01 MiB | 0.002 MiB, 19 objects | 0.0% | — |
| Big files: 40×640 KiB + 2×6 MiB LFS | 3 | 25.0 MiB + 12 MiB LFS | 0.003 MiB | 0.0% | — |
| Big files: 160×640 KiB + 8×6 MiB LFS | 3 | 100.0 MiB + 48 MiB LFS | 0.005 MiB | 0.0% | — |
| Long run: 5,000 entries | 243 | 0.30 MiB | 0.16 MiB, 1,699 objects | **53%** | 250 blobs, 0.06 MiB |
| Long run: 20,000 entries | 957 | 1.20 MiB | 0.64 MiB, 6,697 objects | **53%** | 964 blobs, 0.25 MiB |
| Long run: 80,000 entries | 3,814 | 4.81 MiB | 2.56 MiB, 26,696 objects | **53%** | 3,820 blobs, 0.78 MiB |

The long runs are real engine runs with `commitEntries: 1` and `files: 4`.

- **Why 53%:** every commit rewrites about 6 trees. The instance's `log/` tree grows by one chunk per commit, so its bytes grow quadratically with the run's length. Blobs are small, delta-compressed log chunks.
- **When blob:none buys little:**
  - Any long run of small commits: it saves at most about 47% of a pack that is small to begin with.
  - Any restart whose parent tree holds the large files. Those blobs are eager anyway, because step 1 of `restartFrom` opens every file of the parent's tree.
  - In both shapes, the working files are shipped as today, and they are a full second copy of the current state.

## Q2: costs against the bundle copy

workerd 1.20260730 in Miniflare, local, one process holding every object. All runs were under the shared flock. Repeats: 2 at 5 and 37 MiB of the big shape; 1 for every other row. "Recv" is the bytes sent between objects. "Sub" is subrequests from the alternative's object in the restart event.

| Run | Mode | Wall | workerd CPU | Heap peak + | Heap+buffers peak + (abs) | Live after + | RSS peak + | Recv | Sub | Copy's git store |
|---|---|---|---|---|---|---|---|---|---|---|
| Big 5 MiB | bundle | 1,055 / 1,057 ms | 1.39 / 1.46 s | 8.0 / 9.5 MiB | 14.1 / 23.9 (24.6 / 34.5) | 0.55 | 20 / 18 | 10.0 MiB | 1 | 5.01 MiB, 55 loose files |
| Big 5 MiB | partial | 299 / 302 ms | 0.31 / 0.29 s | 5.4 MiB | 10.5 (21.0) | 0.73 | 8.6 / 8.1 | 5.0 MiB | 6 | 0.01 MiB |
| Big 37 MiB | bundle | 3,849 / 3,865 ms | 4.3 s | 21 / 22 MiB | 23.6 / 28.4 (34 / 39) | 0.55 | 28 / 25 | 74.0 MiB | 1 | 25 MiB + 12 MiB LFS |
| Big 37 MiB | partial | 830 / 859 ms | 0.81 / 0.83 s | 6.4 / 6.7 MiB | 14.6 / 15.3 (25) | 0.74 | 8.2 / 8.1 | 37.0 MiB | 6 | 0.01 MiB |
| Big 148 MiB | bundle | 11,104 ms | 11.6 s | 22.8 MiB | 48.9 (59.4) | 10.9 | 102 | 296 MiB | 1 | 100 MiB + 48 MiB LFS |
| Big 148 MiB | partial | 1,969 ms | 1.97 s | 25.5 MiB | 35.5 (46.1) | 0.75 | 7.7 | 148 MiB | 6 | 0.01 MiB |
| Big 37 MiB stamped* | bundle | 3,523 ms | 3.9 s | 27 MiB | 54 (64.6) | 0.55 | 35 | 74 MiB | 1 | — |
| Big 37 MiB stamped* | partial | 5,753 ms | 6.2 s | 19 MiB | 39 (49.5) | 0.49 | 7.9 | 62 MiB | 6 | (25 MiB prefetched) |
| Big 148 MiB stamped* | bundle | 14,942 ms | 15.3 s | 51 MiB | 114 (**124.5**) | 10.4 | 103 | 296 MiB | 1 | — |
| Big 148 MiB stamped* | partial | 23,010 ms | **23.6 s** | 9.4 MiB | 16.8 (27.4) | 0.52 | **161** | 248 MiB | 6 | (100 MiB prefetched) |
| Long 5,000 entries | bundle | 870 ms | 1.13 s | 7.1 MiB | 15.9 (30.4) | 1.4 | 28 | 0.89 MiB | 1 | 0.38 MiB pack |
| Long 5,000 entries | partial | 1,051 ms | 1.36 s | 4.7 MiB | 17.7 (32.2) | 2.2 | 9.8 | 0.81 MiB | 6 | 0.30 MiB |
| Long 20,000 entries | bundle | 2,637 ms | 3.24 s | 19 MiB | 39 (62) | 3.7 | 79 | 3.54 MiB | 1 | 1.52 MiB |
| Long 20,000 entries | partial | 4,892 ms | 5.71 s | 33 MiB | 61 (84) | 4.9 | 93 | 3.23 MiB | 6 | 1.20 MiB |
| Long 80,000 entries | bundle | 13,748 ms | 14.9 s | 15 MiB | 42 (80) | 10.5 | 134 | 14.2 MiB | 1 | 6.09 MiB |
| Long 80,000 entries | partial | **52,521 ms** | **56.0 s** | 22 MiB | 54 (91) | 14 | **476** | 12.8 MiB | 6 | 4.57 MiB |

\* "Stamped": the large files' commit carries the last step's stamp, so the restart's parent holds them. This is the case where partial must fetch the large blobs eagerly. Both modes then failed after the copy ("had ended at …"), because the seed committed the files after the run completed. These rows measure the copy, not a complete restart.

In the unstamped big rows (the large-run harness's own seed), the restart's parent precedes the large files. Partial then skips the pack and the LFS objects, but still ships the 148 MiB of working files.

**Longest single event.** The restart event on the alternative's object is the whole wall time above, and it is CPU-bound: workerd CPU roughly equals wall time. The original's longest served git request was 36 ms (big), 1.0 s (20k entries) and **15.0 s (80k entries)**. That last one is upload-pack enumerating 26.7k commits and trees.

**What I could not measure:**
- The CPU of each object separately: all objects share one isolate and one process, so the CPU figures are the whole workerd process.
- A client-side per-subrequest wall time: workerd's `Date.now()` did not give one.
- Anything on Cloudflare itself.
- LFS lazy fetch inside a successful restart. Its code path exists, but no seed had LFS objects in the parent tree of a restart that succeeded.
- The alternative's archive (backfill) at scale. It passed only functionally, in the federation suite.

## Q3: later reads

Each read is `readFile` of the alternative at an early stamp before its branch point, 5 stamps per run. Long runs, partial mode:

| Run | Latency per read, partial | Latency per read, bundle | Lazy fetches per read |
|---|---|---|---|
| 5,000 entries | 16–24 ms | 7–12 ms | 1 |
| 20,000 entries | 24–33 ms | 10–19 ms | 1, once 2 |
| 80,000 entries | 42–80 ms | 14–37 ms | 1 |

- Each lazy fetch is 2 subrequests (info/refs, then fetch) and brings about 0.4–0.7 KiB.
- Memory did not move measurably.
- There is no batching. The restore reads the snapshot, then the data file, one at a time, and each miss is its own round trip. A wider read, such as a debugger view of many files at an old commit, would cost one round trip per blob unless the caller prefetches through `promisor.prefetch(ids)`.
- In the big shape, nothing was lazy: all its stamps fall in commits whose blobs were prefetched.

## Q4: per-event budget

**Budget I assumed.** `developers.cloudflare.com` cannot be reached from this session, so these figures are from memory: 128 MB per isolate; 30 s CPU per request by default; 1,000 subrequests per invocation on paid Workers (50 on free); 6 simultaneous open connections; request and response bodies stream between objects.

**Subrequests.**

| Event | Partial | Bundle |
|---|---|---|
| Restart | 6, constant: 1 for the working files, 3 for the clone (info/refs, ls-refs, fetch), 2 for the prefetch. Plus 1 per LFS object of the parent tree, and 2 per lazy blob. | 1 |
| A later old read | 2 per blob it misses | 0 |
| The alternative's archive | 2 per batch of 2,000 missing blobs | 0 |

Only one connection is ever open at a time, because the working files are read to their end before the clone starts.

**When the original is unreachable** (its git route answers 503):
- A lazy read fails at once, in 7–22 ms, with `object <id> is stored but cannot be read: remote: unavailable … returned error: 503`.
- The same read succeeds once the original is back; nothing is left broken.
- An alternative whose blobs are lazy is not self-contained. Its old history, and its archive, depend on the original's object staying alive and unarchived.
- Once the original is archived, its git route 404s. A later lazy read then fails for good. The restart itself falls back to the bundle copy.

## Eager versus lazy: what the restart and the debugger actually read

- **Commits.** `history.restore` walks `repo.log()` from head, and the engine's restart point is the last step at or before `at`. My first version computed the parent from `at` alone and took 2 lazy fetches inside the restore: of the parent's `run.json` and the snapshot.
- **The parent commit's whole tree.** `restartFrom` step 1 copies every file in it: snapshots, data, `.gitattributes`, LFS pointers.
- **Head.** Only `run.json`.
- **LFS objects.** Only the parent tree's, plus any content refs logged after that commit, through `openObject`.
- **Working files.** All of them: the log chunks are read from the run folder.
- **Debugger and old-stamp reads.** The snapshot and the files at the commit of that stamp: lazy, one round trip each.
- **The alternative's archive.** Every reachable blob, so a full backfill.

## Failure modes and lessons

1. **CPU, not bytes, is the cost of partial on long runs.** The clone costs per object. With 26.7k commits and trees, partial took 52 s and 56 s CPU in one event, over the 30 s default; the bundle took 14 s. The original's upload-pack alone took 15 s in one event, and RSS rose by 476 MiB.
2. **Partial is slower when the large blobs are in the parent tree.** At 148 MiB it took 23 s against 15 s. upload-pack inflates and deflates the blobs again, where the bundle copy reuses the pack. RSS rose by 161 MiB.
3. **It only wins clearly for one case:** large blobs in old commits that the restart point does not reach. That is 5.6× faster and half the bytes at 148 MiB. Even there, the remaining cost is the working files, shipped as today, which duplicate the current state.
4. **An alternative that depends on its original.** Lazy reads, the archive backfill and the LFS oids its trees do not list all need the original's object. Logged content refs that are in no tree are not backfilled into the alternative's archive (a gap left open here).
5. **Bundle-copy memory at 148 MiB.** The baseline's heap with buffers peaked at 124.5 MB in the stamped run, which is near the 128 MB limit.

## Recommendation

Do not adopt blob:none partial clone as the general restart copy.

- For FSM runs, the history's weight is commits and trees, about 53% of the pack for long runs. Those are exactly what partial fetches eagerly, and per object it is slower than reading the bundle in this implementation.
- The large-blob case gains little while the working files are still shipped. It loses when the large files are in the restart's parent.

If any of it is kept, keep the narrow parts:
- serving the original's objects by id, for a lazy fallback;
- LFS by oid;
- skipping the head checkout in `readBundle`.

Better levers to try are a working copy that does not duplicate committed files, and a commit-depth (shallow) cut rather than a blob cut.
