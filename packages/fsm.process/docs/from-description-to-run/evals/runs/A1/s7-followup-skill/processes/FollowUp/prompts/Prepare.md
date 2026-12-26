Prepare the repository of each lane in `lanes`.

For each repository:

1. Clone it with push access into its own folder under `workspace` (`gh repo clone <owner/name> <workspace>/<name>`). When the clone is already there, fetch instead.
2. List its deferred bugs: its open issues that `docs/agents/issue-tracker.md` (under the folder `project`) counts as deferred, from `gh issue list -R <owner/name>`.
3. Note its release mechanics from its own `PUBLISHING.md`, or its `ci.yml` when it has none: the version pull request, the publish job, how a first publish works.
4. Find which of its packages npm has never served (`npm view <package> version` answers 404).

Change nothing else in the repositories.

Return the variables:

- `event`: `prepared`.
- `preparations`: one entry per repository, `{ repo, checkout, deferredBugs, mechanics, newPackages }`: `repo` as `owner/name`; `checkout` the clone's absolute path; `deferredBugs` a list of `owner/repo#n: title`; `mechanics` a few sentences covering the three points; `newPackages` a list of package names. Empty lists when there are none.
