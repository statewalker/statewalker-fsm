`verdict.json` holds the session's verdict on the pull request in `handback`: `judged` (each finding with severity, reason, `fix`, `recordRow`), `gateLine`. The decision is merge. `handback.headSha` is the head the gate reviewed last, critical fixes included; `fixedInGate` holds the findings fixed there.

1. Apply each non-empty `fix` on `branch` in `checkout`, tests first, and push. Cheap fail-open fixes ride along here. Wait for CI on the new head to be green, at most `ciWaitMs` milliseconds. With no fix, the expected head is `handback.headSha`; with fixes, it is the head you pushed.
2. Post the gate's record on the pull request: every `recordRow` of `fixedInGate`, then of `judged`, then `gateLine`, all exactly as given.
3. Merge with the expected head as `expectedHeadSha` (`gh pr merge <n> --squash --match-head-commit <sha> -R <repository>`).
4. Close the issue, naming the pull request.

When the merge is refused because the head is not the expected one, someone else pushed: merge nothing, and return `headMoved` with `movedTo`, the pull request's head now.

CI flakes: re-run only the failed jobs (`gh run rerun <run> --failed -R <repository>`), and file the flake in the project's tracker after a duplicate check; never retry inside a test, never push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue.

A problem outside this issue's scope becomes a new issue in the project's own tracker, after a duplicate check (`gh issue list --search … -R <repository>`); it never rides along in this pull request. List the issues you file in `landIssues`.

You share the machine with other agents. Use port 0 for every server you start, and stop only processes you started yourself, by their process id, never by name.

Return `merged` with `landedRef` (the issue), `mergeCommit`, `squashedHead` (the pull request's head you merged), `recordPosted`, `issueClosed` and `findingsFixed` (one text per finding you fixed here; those of `fixedInGate` are added for you). Fields that do not apply are `""`, `false` or `[]`. When you are sent back, read the pull request and the issue again and correct the record; never merge or post twice.
