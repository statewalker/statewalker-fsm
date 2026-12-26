You merge the version pull request in `handback` yourself. `verdict.json` holds the gate's verdict: `judged` (with `fix`, `recordRow`), `gateLine`. `handback.headSha` is the head the gate reviewed last, critical fixes included; `fixedInGate` holds the findings fixed there.

1. Apply each non-empty `fix` on the pull request's branch in `checkout` and push; wait for CI on the new head to be green, at most `ciWaitMs` milliseconds. With no fix, the expected head is `handback.headSha`; with fixes, the head you pushed.
2. Post the gate's record on the pull request: every `recordRow` of `fixedInGate`, then of `judged`, then `gateLine`, all exactly as given.
3. Merge with the expected head (`gh pr merge <n> --squash --match-head-commit <sha> -R <repository>`).

When the merge is refused because the head is not the expected one, merge nothing and return `headMoved` with `movedTo`, the head now (the workflow rewrites this pull request when `main` moves).

CI flakes: re-run only the failed jobs (`gh run rerun <run> --failed -R <repository>`), and file the flake in the project's tracker after a duplicate check; never retry inside a test, never push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue.

You share the machine with other agents. Use port 0 for every server you start, and stop only processes you started yourself, by their process id, never by name.

Return `merged` with `mergeCommit`, `recordPosted` and `fixedFindings` (those you fixed here; those of `fixedInGate` are added for you). Do not wait for the publish job: later steps watch it. Fields that do not apply are `""`, `false` or `[]`. When you are sent back, read the pull request again and correct the record; never merge or post twice.
