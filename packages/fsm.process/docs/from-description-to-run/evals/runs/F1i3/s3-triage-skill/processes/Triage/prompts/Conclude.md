Weigh the findings (`verification`, `established`, any `answers`) against the maintainer's `direction`.

**Changed picture.** Only while `newFindings` is true: when verification or grilling changes the picture
the maintainer had when directing (`recommendation`), for example the claim failed, the detail is
insufficient, or the scope moved, so that another category or state now fits, return `event`: `pictureChanged`
with the variable `recommendation`, updated: `category`, `outcome`, `reasoning` (what changed),
`codebase`, `needsGrilling`, and `implementedAt` for `alreadyImplemented`. Return no `decision` then.

**Otherwise** the direction stands: return `event`: `settled` with the variable `decision`:

- `category`: as directed.
- `state`: the directed outcome; `wontfix` for `alreadyImplemented` and `rejected`.
- `wontfixCause`: the directed outcome, only when `state` is `wontfix`; leave it out otherwise.
- `reasoning`: why this outcome, following `direction.comment`; for `ready-for-human`, why it cannot be
  delegated (judgment calls, external access, design decisions, manual testing).
- `verification`: `verification` as it is.
- `established`: everything resolved so far: `context.established`, what grilling resolved, and any
  last `answers` not yet listed.
- `questions`: for `needs-info`, at least one specific, actionable question for the reporter (never
  "please provide more info"), not one already answered.
- `implementedAt`: for `alreadyImplemented`, where the change lives (`direction.implementedAt`).
