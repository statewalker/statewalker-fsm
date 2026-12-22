# Restart from here across objects fetches shallowly, then completes in the background

- Status: accepted (2026-12-21; the human chose option B on #415)
- Tickets: #415 (design), #490–#494 (implementation), #489, statewalker/webrun-vcs#972

## Context

Where each run has its own Durable Object, Restart from here copies the original run into the
alternative's object. Today the copy is a streamed git bundle of the whole run repository, its LFS
objects and its working files (#404, #410, #411). The copy costs O(history). On workerd-runs, a
run with a 9.75 MiB working set and 156 MiB of history took 14.8 s and moved 166 MiB, and a
148 MiB copy peaked at 124.5 MB of heap and buffers, close to an object's 128 MB.

webrun-vcs already has shallow fetch, partial fetch, promisor remotes and lazy fetch. Three
throwaway prototypes compared their options with the bundle copy (branches `proto/415-shallow`,
`proto/415-partial` and `proto/415-lifecycle`; each has its report under
`packages/fsm.process/proto415/`).

## Decision

1. **Shallow copy plus one prefetch batch.** The original's run object serves its repository
   over git protocol v2, upload-pack only, on `…/<run>/git` (`run.restore` is checked). The
   alternative's object:
   - fetches shallowly, down to the restart's parent commit;
   - fetches the parent tree's blobs in one `prefetch` (the checkout reads every file);
   - fetches the LFS objects explicitly by oid (git's lazy fetch does not cover LFS);
   - takes the working files that the last commit lacks.

   The original becomes the copy's promisor remote. The restart costs O(working set): 1.5 s and
   19.5 MiB in the case above. The cost does not grow with the history.
2. **Completed in the background.** The alternative fetches what it lacks in paced alarm slices,
   at most about 8 MiB and one request between objects per slice. Once complete, it drops the
   promisor remote and the shallow state. Its own archive completes it first: an archive holds the
   shared history.
3. **The original waits for its incomplete alternatives.** The original keeps a dependents record,
   written at restart and cleared when an alternative reports itself complete. While the record is
   not empty, the original's archive and delete refuse (or wait). The shared history is never
   lost.
4. **An archived original** keeps the bundle copy: its object no longer has a repository to serve.
5. **Lazy reads fail loudly.** An unreachable original is an error of its own, never a truncated
   history (webrun-vcs#972). An absent LFS object is never read as an empty file.

Each new stored shape has one module that reads and writes it: the copy's shallow and promisor
state, the dependents record, and the git route's path and options.

## Options not taken

- **Keep the bundle copy (A).** It adds no coupling between objects, but stays O(history) and
  near the memory limit for large runs. Its working-file duplication is fixed in either design
  (#489).
- **Partial clone, `blob:none`.** In long runs, commits and trees are about 53% of the pack. An
  80,000-entry run took 52.5 s and 56 s of CPU in one event, and 23 s when the parent holds the
  large files, which is slower than the bundle copy.
- **Lazy for good, served from pack + idx archives (C).** Every alternative would depend on its
  original's archive for good, and deleting the original would break it. An idx written beside the
  archive bundle stays possible later, so an original could be archived without waiting; it is
  not the rule.

## Consequences

- A run repository can be incomplete for a while (shallow, with a promisor remote). Its tools
  read through lazy fetch until it completes, which takes seconds to minutes.
- Two objects are coupled until then: the original's archive and delete can be delayed.
- The figures come from local workerd and Node. Cloudflare's own limits (128 MB per isolate,
  30 s CPU per event, subrequests per invocation) were assumed, not checked against its
  documentation. They are not confirmed yet: the scale test of #491 repeats the comparison on
  local workerd only, and #496 checks the limits on Cloudflare itself.
