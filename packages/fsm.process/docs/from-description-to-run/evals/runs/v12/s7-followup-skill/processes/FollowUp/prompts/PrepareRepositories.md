Prepare one repository: the first lane of `orderedLanes` whose repository is not yet in `repositoryRecords`.

Read with `read_data`: `orderedLanes`, `repositoryRecords`, `inCloud`.

1. When `inCloud` is true, attach the repository with `add_repo` and `access: "push"`, clone it and register it. Otherwise use an existing checkout, or clone it.
2. List its deferred bugs from its tracker.
3. Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works. A repository that releases nothing says so there.

Outputs:
- `repositoryRecord` = `{ "repository" (as in orderedLanes), "checkout" (the checkout's path), "deferredBugs" (issue references, [] when none), "releaseMechanics" (never empty), "registered" (true once attached, cloned and registered in the cloud; false elsewhere) }`
- `event` = `repositoryPrepared`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the repository has a checkout, its deferred bugs and its release mechanics.
