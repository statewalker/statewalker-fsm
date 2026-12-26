Find every issue of `laneResults` whose `state` is `deferred` and whose `needsRelease` is not listed in the
`versions` of a `confirmed` entry of `releaseResults`. Its release will not come in this run.

On each such issue, post `Waiting on human: release <needsRelease>`, with what blocks that release (from
`releaseResults`, or that no version pull request releases it). Do not post it twice.

Return:

- `event`: `releasesSettled`, once every such issue is commented.
- `markedResults`: `releaseResults` with each of those issues added to the `issuesWaiting` of the entry
  whose `versions` hold its `needsRelease`. Keep every entry's `repository`, `pullRequest` and `state`
  unchanged. When no entry holds that version, add one for the repository that publishes the package, with
  `state` `waitingOnHuman`, `versions` naming the needed release, `humanSteps` saying how to release it,
  and the issue in `issuesWaiting`.
