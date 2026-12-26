# The merge gate

A pull request merges when its checks are green, one fresh reviewer has reviewed its head commit, and every finding is judged.

## Rubric: classes of change

- a: internal only
- b: a published API
- c: a storage format
- d: authority newly granted to requests that did not have it
- e: the release path

## Severity

- critical: data loss, or a hole open to anyone. Fixed, then reviewed again; at most three passes.
- high: wrong behaviour a user meets, or something that fails open. Fixed before the merge.
- medium, low: below the gate. Fixed when cheap, else recorded.

## The record

A comment on the pull request before the merge: one row per finding, then the gate line.

- Row: `| <id> | <severity> | <class> | <what was done> |`
- Line: `<!-- gate: pass=<n> head=<the first 7 characters of the head commit> decision=<merge or merge-after-fix or reverify or waiting> -->`
