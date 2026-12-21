# #415 prototype "lifecycle": where lazy objects come from once the original is archived or deleted

Branch `proto/415-lifecycle` (commit cb12076, pushed), worktree `/home/user/proto415-lifecycle`.
Throwaway; never merged.

## What I built

- `packages/fsm.process/proto415/lifecycle.ts`: an in-process Node harness. Each "object" is its
  own run store (`nodeRunStore`) under one root. It uses fsm.process's own git layer (`webrunVcs`
  with `DURABLE_OBJECT_MEMORY_PROFILE.vcs`, `writeBundle`/`readBundle`/`parseBundle`) and
  vcs-core 0.17 / vcs-store-files 0.17 (the catalog's versions; no bump needed).
  - **seed**: an original run with C commits. Each commit rewrites incompressible 640 KiB files
    over a few fixed paths, appends to `log.jsonl`, and the run is then repacked. Sizes: S 7.5,
    M 37.5, L 150 MiB.
  - **partial**: the lazy alternative at the point (75 % of the commits). Its eager set is
    blob:none plus the blobs of the point's tree: every commit and tree up to the point, and the
    working files. One in-process "upload-pack" (`writePack` from the source, reusing stored
    entries) is imported by `importPack`. A `PromisorFetcher` on the alternative's
    `objects.promisor` serves each lazy fetch the same way; one fetch counts as one subrequest.
  - **L1 / L2 / L3**: see below. The wrappers count range reads and bytes, and sample
    `process.memoryUsage()` every 1 ms and on every chunk.
- `proto415/lc-run.sh` and `lc-all.sh`: the driver. Every run was under `flock …/measure.lock`,
  with 2 repeats × 3 sizes. Raw rows are in `proto415/results/rep{1,2}-{S,M,L}-*.rows.json`.
- Small fixes so the branch installs: I dropped the private `@statewalker/cellb` dev dependency
  (its tarball returned 403) and revived `apps/fsm-process-explorer` from 0ab6568^. The
  workerd-runs harness itself is **not used** (see "Not measured").

## Table

Node 22, 4 cores. Both sides run in one process, so each figure is an upper bound for either
object. Memory figures are above the level before the step. Wall times are rep1/rep2, ms. The
other columns were identical in both repeats.

| step | size | wall ms | CPU ms | heap peak + | heap+buffers peak + | buffers live after | RSS peak | wire MiB | requests | stored in alt |
|---|---|---|---|---|---|---|---|---|---|---|
| **baseline: bundle copy** | S | 503/475 | ~600 | 18.2 | 47.0 | 1.0 | 198 | 7.5 | 1 | 10.0 MiB |
| | M | 638/652 | ~775 | 18.8 | 44.2 | 4.1 | 208 | 37.5 | 1 | 40.0 MiB |
| | L | 2295/2346 | ~2500 | 19.9 | 66.0 | 15.6 | 220 | 150.1 | 1 | 155.1 MiB |
| partial: eager set | S | 260/238 | ~315 | 19.3 | 31.6 | 0.9 | 186 | 2.5 | 1 | 2.5 MiB (50 obj; 13 blobs absent) |
| | M | 121/168 | ~210 | 13.0 | 21.8 | 1.6 | 186 | 2.5 | 1 | 2.5 MiB (61 absent) |
| | L | 179/411 | ~300 | 15.2 | 32.2 | 3.3 | 189 | 5.0 | 1 | 5.0 MiB (216 absent) |
| L1 walk for absent blobs (per event) | L | 13/23 | ~30 | 4.8 | 4.9 | 0.1 | — | 0 | 0 | — |
| **L1 one slice (16 blobs, ≈8 MiB)**, worst slice | L | 432 | 735 | 13.1 (1st), else ~5.3 | 44.6 (1st), else ~22 | ~1.1 | 216 | 8.1 | 1 | — |
| **L1 total to complete** | S | 218/202 | — | — | — | — | — | 3.1 | 1 slice | 5.6 MiB |
| | M | 1544/1609 | ~2.2 s sum | — | — | — | — | 25.0 | 4 slices | 27.5 MiB |
| | L | 6096/6183 | ~8.5 s sum | — | — | — | — | 107.5 | 14 slices | 112.6 MiB |
| L2a archive as bundle (today) | L | 852/874 | ~900 | 12.4 | 51.4 | 15.0 | 228 | — | — | 150.1 MiB archive |
| L2b archive as pack + idx (one pass, `onEntry`) | L | 1560/1836 | ~3400* | 8.7 | 33.8 | 13.8 | 229 | — | — | 150.1 MiB + **17.5 KiB idx** |
| **L2a lazy read of 1 old blob from the bundle** (no idx, so index the whole pack = reload) | S/M/L | 458 / 435 / 1602 | 695 / 626 / 1946 | ≤11.8 | 23–37 | ~0 | 245 | reads 7.5 / 37.5 / **150.1 MiB** | 1 stream | scratch copy 7.5 / 37.5 / 150.1 MiB |
| **L2b lazy fetch of 1 old blob, pack + idx** | S/M/L | 35 / 41 / 41 | ~57 | 5.3 | 11.8 | 0.1 | 233 | archive reads 8, 1.33 MiB; wire 0.63 | 1 | — |
| L2b batch of 16 | L | 424/410 | ~670 | 5.4 | 21.8 | 0.3 | 240 | 45 range reads, 17.2 MiB; wire 8.1 | 1 | — |
| L2b batch of every absent blob (216) | L | 1880/1846 | ~2900 | 6.9 | 21.1 | 0 | 239 | **523 range reads, 225.9 MiB**; wire 107.5 | 1 | — |
| **L3 archive an incomplete alt, original gone** | S/M/L | 9–15 | ~25 | ≤4.2 | ≤5 | ~0 | — | fails: `object … is missing` after the 120-byte header; nothing left in the archive | — | — |
| L3 complete before archive (one prefetch) | L | 1583/1822 | 1788/2728 | 8.7 | 47.2 | 10.9 | 224 | 107.5 | 1 | — |
| L3 then archive the alt (bundle) | L | 2438/2672 | ~4200 | 2.7 | 60.1 | 11.3 | 251 | — | — | 112.6 MiB archive |

\* L2b's CPU is twice the bundle's only because my prototype re-runs `writePack` without
`deltaCandidates` (every blob is delta-searched). `writeBundle` passing `onEntry` to its own
`writePack` would cost the same as today's bundle plus sorting the entries. M's "then archive
the alt" took 5–6 s against L's 2.5 s. I did not investigate it (probably the delta search over
the alt's two packs).

## Findings per option

**L1, complete in the background.**
- Each slice is one subrequest. At 8 MiB a slice took ≤0.43 s wall and ≤0.74 s CPU, and its
  heap with buffers peaked at ≤45 MiB, ~22 MiB after the first slice. Every figure stays flat
  as the run grows.
- The walk that finds the absent blobs is cheap enough to redo each event: 23 ms for 216 blobs,
  because every tree is present. No cursor needs to be stored.
- Total CPU is ~3.4× the bundle copy at L (14 slices, 8.5 s against 2.5 s). Each slice
  re-reads the original's pack windows, and each slice is a new pack in the alternative.
  "Complete" is checked by listing the branch through `withoutLazyFetch`, then
  `setFetcher(undefined)`. It worked in all 6 runs.
- In production, wall time to completion is slices × (slice + alarm delay). Locally, workerd
  runs alarm rounds every 5 s (root research note, cluster-rebalancing-and-failover.md). That
  gives ≈70 s at 150 MiB if one slice runs per alarm, unless one alarm loops several slices
  under its CPU budget.
- The original stays "needed" for that window, so its archive and delete must wait. Today it has
  no way to know. `archiveRun` only scans its *own* run store for alternatives (archive.ts,
  "its alternative … is in the run store"), and across objects every alternative lives in
  another store.
  - Needed: a **dependents record** on the original (or in the RunDirectory), written by the
    restart and removed when the alternative drops its promisor.
  - archive/delete of the original refuses (or defers through an alarm) while the record is
    non-empty. The wait is bounded by the remaining backfill: seconds of work per 100 MiB, plus
    alarm spacing.

**L2, serve from the archive.**
- **A pack without an .idx is not usable for lazy reads.** One old blob from today's bundle
  means index-packing the whole pack. That reads 100 % of the archive and writes a full scratch
  copy (150 MiB at L): 1.6 s, the same cost as a reload or the bundle copy itself. So with
  today's archive format, L2 brings nothing over today's path (#458 serves the archived bundle
  as the copy).
- **With an idx beside the pack, lazy reads are cheap and do not depend on the run's size.**
  - The idx costs 17.5 KiB for 600 objects (~28 B per object). It is computed in the same pass
    from `writePack`'s `onEntry` (id, offset, crc32).
  - Gotcha: `writePackIndexV2` does not sort. Unsorted entries gave an idx that git's
    `verify-pack` calls bad, and our reader missed objects.
  - One blob took 41 ms, 8 range reads (refs, idx, pack windows) and ≤12 MiB of memory.
  - A 16-blob batch took 0.4 s and 45 reads. All 216 absent blobs took 1.9 s and 523 reads.
  - Pack-window reads over-read about 2× (226 MiB read for 107 MiB served). On R2 that is 523
    GETs. At tens of ms each, if sequential, that is 10–25 s and needs batching under the
    subrequest limit. Not measured on R2.
- Either side can do the reads, with the same code:
  - the original's object can serve upload-pack over the archived pack + idx (no reload);
  - or the alternative's object can open the archive store directly: a read-only files backend
    over `<run>/.git/objects/pack/*.{pack,idx}` + refs. This needs no original object at all,
    which survives the original's deletion only if its archive is kept.
- Format: the prototype stored the pack and idx as a bare repository. Keeping the bundle
  (git-readable) plus an `.idx` whose offsets are shifted by the header's length would need a
  files view that maps the pack's range reads to the bundle's. I did not build it.
- LFS objects are already archived one file per oid, so their lazy reads by oid are
  random-access today.

**L3, complete before archive.**
- Today, archiving an incomplete alternative fails fast and safely.
  - `writeBundle` opens its own backend without a promisor fetcher, so `listObjects` throws
    `MissingObjectError` before any pack byte. Only the 120-byte header was produced, the
    temporary file was discarded, the index was not marked archived and the folder was not
    removed.
  - That holds even while the original is alive, so a lazy alternative cannot be archived at
    all until it is completed. There is no silent corruption.
- The real hazard is the **original deleted with no archive**. The alternative is then
  permanently incomplete: it can never be archived, and every read of an old point fails
  (`object … is missing` through the fetcher). This is data loss of the shared history.
- Completing before archive costs at L one 107.5 MiB prefetch (1.6–1.8 s, ≤47 MiB). Done as
  one event, that is unbounded in the run's size. Done as L1 slices, it is bounded. Then the
  bundle is 2.5 s.
- Guard to adopt:
  1. archiveRun of an alternative refuses when its store has a promisor and the branch does not
     list without lazy fetch ("incomplete: complete it first"), or it runs the L1 loop first.
  2. Deleting an original refuses while it has incomplete dependents.
  3. Archiving an original is either refused the same way, or allowed only when the archive
     keeps pack + idx (L2).

## Eager vs lazy (what this prototype assumed)

- Eager means blob:none plus the point's tree: commits and trees up to the point, and the
  working files. That came to 2.5–5 MiB against 7.5–150 MiB copied today.
- Lazy means older blobs only. History after the point is never needed: the completed
  alternative holds 112.6 MiB against the 155 MiB the bundle copy stores.
- I did not instrument which objects the debugger or `restartFrom` actually read. The restart
  agents cover that. If those reads walk older blobs, those reads are lazy fetches, and the
  lifecycle rules above apply to them too.

## Durable Object budget relied on (developers.cloudflare.com was NOT reachable from this session; figures from memory, to verify)

- 128 MB memory per isolate, shared by the objects in it.
- CPU 30 s per request by default, configurable up to 5 min on paid plans. It resets on each
  incoming request and each alarm.
- Alarms: one pending alarm per object, retried with back-off on failure, about 15 min of wall
  time per alarm invocation.
- Subrequests per invocation: 50 free and 1,000 paid historically, raised since (I believe the
  paid default is now 10,000). Unverified.
- R2 supports ranged GETs. Each R2 or DO binding call likely counts toward the subrequest
  limit. Bodies stream between objects.

Every per-event figure measured here (≤0.75 s CPU, ≤66 MiB with buffers for both sides
together, ≤523 range reads in the worst batch) is inside those numbers. A whole completion in
one event is not, for large runs.

## Not measured

- workerd and the workerd-runs host: no isolate heap via the inspector, no real DO RSS, no
  SQLite store. Node's `process.memoryUsage()` stands in.
- Real R2 latency.
- LFS lazy fetch.
- git's own `BackfillCommand` and `servedRepositoryOf`/`serveGitService` over the wire: I used
  the same primitives (`writePack`/`importPack`/`PromisorFetcher`) in process, without the
  pkt-line framing or a WorkingCopy.
- Alarm pacing.

## Lessons

- An archive without an index is cold storage only. Lazy reads need the idx, and the idx is
  almost free if it is written in the same pass as the pack.
- Completion is cheap per byte but must be sliced. Slices are flat in memory and CPU.
- The cross-object dependency is invisible today. Neither the original's archive check nor the
  alternative's archive knows about it. Without a dependents record, deleting an original
  silently strands its alternatives.

## Recommendation

1. Adopt **"an alternative is complete before its original may be archived or deleted"** as
   the invariant. Enforce it with a dependents record on the original, written at restart and
   cleared when the alternative drops its promisor, and with refusals on archive and delete
   (deferred by an alarm, not failed, when the human asked).
2. Make completion **always in the background** (L1): one ≤8 MiB slice per alarm, one
   subrequest each, until complete. The wait it imposes on archiving the original is the
   remaining backfill, seconds per 100 MiB plus alarm spacing.
3. Guard the alternative's own archive: refuse while it is incomplete, or complete it first.
4. Treat "archives keep pack + idx and serve lazy reads" (L2) as a cheap later addition, not the
   rule:
   - write the idx beside the bundle via `onEntry` (sorted);
   - it lets an original be archived without waiting, and it lets a long completion survive the
     original's archive;
   - it does not cover deletion, which must still wait for completion or keep the archive.

Report path: `/tmp/claude-0/s/388257914651/scratchpad/415/lifecycle-report.md`
