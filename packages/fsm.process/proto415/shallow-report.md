# statewalker-fsm#415 prototype "shallow": shallow fetch + lazy fetch from the original's object

Branch `proto/415-shallow` (pushed), commit `d4d2b78`, worktree `/home/user/proto415-shallow`. Throwaway.
Raw rows: `/tmp/claude-0/s/388257914651/scratchpad/415/shallow-rows.jsonl` (main matrix, includes the debugger, unreachable-original, backfill and archive steps), `shallow-rows2.jsonl` (repeat, `working=history`, `prefetch=no`). Read traces: `shallow-dump-16-shallow-{head,far}.json`, `shallow-dump-nopf-shallow-{head,far}.json`.

## What I built

- `packages/fsm.process/src/durable-object/restart-shallow.ts` (new):
  - **Original's object** (`serveRunShallow`, checked for `run.restore` as the bundle route is). It serves:
    - `…/<run>/git/info/refs` and `…/git/git-upload-pack`: protocol v2 upload-pack only. I call vcs-transport's `handleInfoRefsV2` and `handleUploadPackV2` directly with `uploadPackFilter: {allowFilter: true}`. `createFetchHandler` does not forward `uploadPackFilter`, so with it the server silently ignored `filter=blob:none` and sent every blob. receive-pack is refused.
    - `…/<run>/point?at=`: returns the head, the parent (the first commit from the head whose stamp is ≤ at) and the depth (the number of commits from the head down to the parent).
    - `…/<run>/working?lfs=…&only=`: the working files as they are shipped today, plus the LFS objects asked for. It reuses `encodeRunCopy` with an empty bundle.
  - **Alternative's object** (`shallowCopy`), in this order:
    1. one call to `point`;
    2. `fetchFromConnection` with `depth`, `filter: "blob:none"` and `+refs/heads/main`;
    3. one `promisor.prefetch` of the parent tree's blobs, plus the head's `run.json` and `.gitattributes`;
    4. a read of the LFS pointers marked in `.gitattributes`;
    5. one call to `working` with those LFS oids.
    It also writes a marker, `.git/fsm-promisor.json`. `promisorInstaller` reads the marker each time a repository opens and installs a `PromisorFetcher`. That fetcher runs one `fetchPromisedObjects` against the original per batch.
  - `backfillCopy` completes a copy before an archive: it walks the alternatives' branches, prefetches the missing blobs, fetches the LFS objects and removes `.git/shallow`.
- Small hooks:
  - `adapters/vcs/webrun-vcs.ts`: `VcsOptions.installPromisor` and `VcsOptions.trace` (traces every commit, tree and blob read).
  - `debug/restart-across.ts`: an optional `materialize` argument in place of the unbundle.
  - `run-object.ts`: an option `restartCopy: {mode: "bundle" | "shallow", prefetch, working}`, the new routes, and the vcs hooks.
- Catalog and environment: vcs-* bumped to vcs-commands 0.23.1, vcs-core 0.19.1, vcs-store-files 0.20.1, vcs-transport 0.22.1 and vcs-transport-lfs 0.16.0. I dropped `@statewalker/cellb` because codeload returned 403 from this box. `tsc` is clean.
- Harness (`apps/fsm-process-explorer/test/proto415/`, `vitest.proto415.config.ts`):
  - `apps/fsm-process-explorer` is revived from `0ab6568^` and trimmed: no playwright and no app build.
  - `proto-host.ts` is workerd-runs plus a seed route, the mode from a binding, counters of the requests between objects, a stats route, a "make the original unreachable" switch and a backfill route.
  - `run415.proto.ts` drives the engine API over the WebSocket and samples the isolate heap through the inspector. It samples RSS only for workerd processes that are its own descendants, because the box is shared.
  - Every measurement ran under the brief's `flock`.
- **Seed** (`seed415.ts`): I did not reuse the large-run seed. Its large-file commit has no stamp, so a restart's parent is the commit before those files, and they never enter the working set.
  - Instead, a run holds H stamped versions of a working set W: F files of 640 KiB plus L LFS files of 6 MiB.
  - Commits: c1 is at `…000001` (a step), c2…c(H‑1) are between, cH is at `…000004` (a step), and the end commit is at `…000027`.
  - "head" restarts at `000004`, so the parent is cH, two commits below the head. "far" restarts at `000001`, so the parent is c1, H+1 commits below the head.
  - Caveat: the run's own metadata (run.json and snapshots) is identical across versions. In a real run it changes at each commit (this matters for question 2).

## Q1: what the restart needs eagerly

I traced it with `prefetch=no`, so every absent object was fetched alone and logged. H=16 and H=2, at both points, gave the same picture:

- **Commits:** every commit from the head down to the parent. `history.restore` walks `repo.log()` from the head, so that was 3 commits for "head" and 18 for "far".
- **Trees:** the head's root (for `run.json`) and the parent's whole tree.
- **Blobs:** every blob of the parent's tree, plus the head's `run.json`. The checkout (`restartFrom` step 1) opens every file of the parent tree. Step 2 compares log chunks against the parent's copies, and step 3 compares the data written since. The parent tree's blobs therefore cannot stay lazy: without prefetch they are fetched one at a time (13 fetches, 26 subrequests). Making them lazy would mean changing `restartFrom` so that it does not materialize the alternative's folder.
- **LFS objects:** every LFS object behind a pointer in the parent tree.
- **Not needed:** the trees and blobs of the intermediate commits, and anything below the parent. The `blob:none` shallow fetch brings the intermediate trees anyway, but that cost is negligible: "far" (H+1 commits) moved only about 10 KB more than "head" (3.947 MB against 3.937 MB at H=16).

**Found:** git's promisor mechanism does not cover LFS. A missing LFS object is checked out as an **empty file and the restart succeeds**: in my first version, the alternative's folder held 1.3 MB where it should have held 7.6 MB. The LFS objects have to be fetched explicitly; the prototype takes them from the parent's `.gitattributes` and pointers.

**Not covered:** an LFS write made after the last commit, which the log names by oid. It would need the same treatment.

## Q2: what happens later

**Debugger** (all history pages, one session moved to `000000`, `000001`, `000002` and `000004`, then the timeline):
- The log and the timeline read only the working files, so they make no lazy fetch.
- A cursor below the branch point triggers **1 lazy fetch** (2 subrequests): the missing parent commit. Under `blob:none` it arrives with its whole ancestry of commits and trees, in 0.7–1.9 KB. That cursor move took 41–261 ms; the others took 15–30 ms. Memory stayed under +2 MiB of heap.
- My seed's metadata blobs are shared across commits. In a real run, each older commit visited would also fetch its `run.json`, snapshots and log chunk: about one fetch (2 subrequests) per commit, unless something batches them. Nothing does today: `restore` reads them one by one.

**Archive of the alternative.** The archive must be complete, and a shallow copy fails it loudly: `object a74c… is missing`.
- After `backfillCopy`, the archive succeeds, and its bytes match the baseline (62,952,534 against 62,952,531).
- The backfill is a single prefetch batch of O(history below the branch point):
  - W=9.75 MiB, H=16: 146 MiB, 105 objects, 14.1 s, one 12 s subrequest, heap +27.6 MiB, heap with buffers 73 MiB;
  - W=39 MiB, H=4 (156 MiB of history): 117 MiB, 11.3 s.
- Batching bounds the round trips (3 subrequests) but not the bytes, the time of one event, or the memory.
- An alternative branched "far" needed nothing, because its own history is c1 and start.

## Q3: cost table (workerd-runs on Miniflare, one local process holding both objects)

One run per configuration, except the W=9.75 MiB / history 156 MiB row: its "1st/2nd" pairs are two runs of the same configuration. "heap+buf" is the absolute isolate heap plus backing stores at peak; it counts buffers already freed but not yet collected, so it is noisy (15 against 64 MiB across repeats of one configuration). "store" is the alternative's SQLite database size. "work=all" ships the working files as today.

| W MiB | history MiB | mode, point | restart ms | heap peak + | heap+buf peak | live after + | RSS + | MiB between objects | subreq/event | longest subreq ms | store MiB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 9.75 | 9.75 | bundle head | 1178 | 4.3 | 23.6 | 0.55 | 15.7 | 19.5 | 1 | 953 | 29.4 |
| 9.75 | 9.75 | shallow head | 1301 | 8.4 | 59.8 | 1.0 | 19.8 | 19.5 | 7 | 471 | 29.4 |
| 9.75 | 39 | bundle head / far | 4357 / 4072 | 20.5 / 23.7 | 53.9 / 51.8 | 0.55 | 30 / 26 | 48.8 | 1 | 4127 | 58.8 |
| 9.75 | 39 | shallow head / far | 1327 / 1439 | 16.5 / 9.4 | 68.7 / 56.1 | 1.0 | 18 / 20 | 19.5 | 7 | 534 | 29.4 |
| 9.75 | 156 | bundle head (1st/2nd) | 14761 / 14791 | 13.6 / 22.5 | 69.3 / 90.5 | 1.6 | 108 / 113 | 165.8 | 1 | 14526 | 176.0 |
| 9.75 | 156 | bundle far (1st/2nd) | 14587 / 14470 | 21.0 / 22.1 | 83.1 / 85.6 | 1.9 | 87 / 112 | 165.8 | 1 | 14347 | 176.0 |
| 9.75 | 156 | shallow head (1st/2nd) | 1474 / 1513 | 10.3 / 3.9 | 63.7 / 15.2 | 1.0 | 24 / 20 | 19.5 | 7 | 534 | 29.4 |
| 9.75 | 156 | shallow far (1st/2nd) | 1632 / 1625 | 13.7 / 13.8 | 64.6 / 64.6 | 1.1 | 19 / 19 | 19.5 | 7 | 548 | 29.4 |
| 9.75 | 156 | shallow head / far, prefetch=no | 1352 / 1560 | 6.6 / 10.5 | 33.5 / 42.3 | 0.9 | 18 / 18 | 19.5 | **31** | 317 | 29.5 |
| 39 | 39 | bundle head | 3458 | 4.0 | 21.0 | 0.55 | 22.3 | 78.0 | 1 | 3024 | 117.4 |
| 39 | 39 | shallow head | 4843 | 20.6 | 41.2 | 2.2 | 20.6 | 78.0 | 7 | 2766 | 117.4 |
| 39 | 156 | bundle head / far | 14435 / 14077 | 14.5 / 4.4 | 31.3 / 25.4 | 3.9 / 4.1 | 107 / 105 | 195.0 | 1 | 13943 | 234.7 |
| 39 | 156 | shallow head / far | 4896 / 4876 | 19.3 / 20.2 | 38.1 / 35.8 | 2.2 | 24 / 25 | 78.0 | 7 | 2829 | 117.4 |
| 39 | 156 | shallow work=history head / far | 4029 / 4078 | 4.2 / 7.7 | 20.6 / 64.0 | 2.2 | 21 / 25 | **39.0** | 7 | 2682 | **78.3** |

**Scaling.**
- At a fixed working set of 9.75 MiB, history at 1x/4x/16x moves the bundle restart from 1.2 to 4.4 to 14.8 s and its bytes from 19.5 to 49 to 166 MiB. The shallow restart stays at 1.3 to 1.3 to 1.5 s and 19.5 MiB.
- At a fixed 156 MiB of history, a working set of 9.75 against 39 MiB moves the shallow restart from 1.5 to 4.9 s. The bundle restart stays at about 14.5 s either way.
- The restart point (head or far) does not change the shallow cost.
- With no history beyond the working set (H=1), shallow brings no gain and is slightly slower: 1.30 against 1.18 s, and 4.84 against 3.46 s.
- Today, the working files duplicate the parent tree: "work=all" ships about 2×W. Shipping only the log, checkpoints and records (`work=history`) gave the same alternative, byte for byte by size, at about W between objects and with the store going from 117 to 78 MiB.

**Not measured:**
- CPU per event: workerd's clocks advance only at I/O, so all times above are wall times.
- Real Cloudflare: everything ran locally.
- Heap per object: both objects share one isolate here, so the heap figures are their sum (an upper bound for either).

## Q4: per-event budget and an unreachable original

**Subrequests per event:**
- shallow restart: 7 in one event. They are: point (1), info/refs + ls-refs + fetch (3), info/refs + fetch for the prefetch (2), working (1). The two info/refs calls could be dropped.
- without prefetch: 31.
- each later lazy fetch: 2.
- backfill: 3.
- bundle restart: 1.

**Durable Object budget assumed** (developers.cloudflare.com is not reachable from this session, so these are from memory and unchecked): 128 MB memory per isolate; 30 s of CPU per request by default; 50 subrequests per invocation on Free and 1000 on Paid, with calls to other Durable Objects counted; 10 GB of SQLite per object.
- Shallow with prefetch fits easily.
- Lazy reads without batching grow at 2 subrequests per object read. A cursor walk over many older commits in one call could approach 50 on Free.
- The backfill before an archive is O(history) in one event: 12–14 s and about 146 MiB through one subrequest, and up to 73 MiB of heap with buffers.

**Original unreachable** (the stub's fetch throws):
- A restart fails cleanly: `Error: Network connection lost.`, with nothing left behind.
- A debugger cursor below the branch point fails with a **misleading** `RangeError: run alt has no history at or before 2026…000000`. The cause is in vcs-core: `commits.load` catches the `PromisorFetchError` and returns `undefined`, so `log()` ends quietly. The same would hold for an archived or deleted original.
- An absent blob throws `PromisorFetchError` (`could not fetch <id> from promisor remote`).
- An absent LFS object would read as an empty file.
- Cursors at or after the branch point keep working (`000004`: running).

## Lessons

1. The restart's eager set is the parent tree's blobs and LFS objects, plus the commit chain from the head to the parent. That makes a restart O(working set), and the measurements confirm it.
2. "Lazy" mostly moves the cost elsewhere. The debugger pays about 1 round trip per older commit. Archiving an alternative pays O(history) in one event (a completeness check is required), and it needs the original to be reachable then. The original also can no longer be deleted or archived without breaking its alternatives' lazy reads, which is a lifecycle coupling.
3. Three silent failure modes need guards before any adoption:
   - LFS objects are not promised by git, so they are checked out empty;
   - commit loads swallow fetch errors, so history looks truncated;
   - `createFetchHandler` drops `allowFilter`, so blobs are fetched eagerly without anyone noticing.
4. The point must be resolved to the step stamp first; `api.restartFrom` maps `at` to the last step ≤ at. I passed step stamps directly. A real route should resolve it on the original's side.
5. The working files shipped today duplicate the parent tree. Dropping their data files halves the bytes in both designs (the bundle copy could do the same).

## Recommendation

Adopt "shallow + prefetch" for the restart: one batch, 7 subrequests, cost O(W) and flat in history. Ship working files without their data. Fetch LFS objects explicitly.

**Do not** rely on unbounded lazy fetch afterwards. Either:
- (a) backfill the alternative asynchronously in its own events, in bounded batches, while the original is alive, and mark it complete before its archive; or
- (b) keep the alternative permanently "promised" and archive only the delta (its branch plus a reference to the original's archive), which needs an archive format change.

Before (a) or (b) can work, map a `PromisorFetchError` surfacing from `commits.load` to an explicit "original unreachable" error, and file the `createFetchHandler`/`allowFilter` gap upstream (webrun-vcs).
