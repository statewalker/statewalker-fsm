Work `issue`, and only it, in `checkout`. Read `brief` first (of its batch sections, only batch `batch` of this repository), then `docs/process/prevention.md` in `rootRepo`. `results` holds how the lane's earlier issues ended. When `brief` names a document you cannot find, go on without it.

The branch is `branch`:

- `previousMerge` empty: start the branch from `origin/main`; when it exists already with this issue's work, continue it.
- `previousMerge` set: first check with `gh pr view` that this pull request has **merged**. Then restart the branch from `origin/main` and push it with `--force-with-lease`. When that push is refused, merge the squashed head named in `previousMerge` into the branch instead, which adds nothing to the next diff.
- Never restart a branch that carries an open pull request for another issue: return `blocked`.

Then:

1. Write the tests first and see them fail for the issue's reason. They go through the production path, not a handler called directly. Name them in `tests`.
2. Fix the issue. Mind its `risk` and `note`.
3. Push, and open a pull request that names the issue (`gh pr create -R <repository>`).
4. Wait for CI on that head, at most `ciWaitMs` milliseconds: a background until-loop on `gh pr checks`, with a long timeout.

CI flakes: re-run only the failed jobs (`gh run rerun <run> --failed -R <repository>`), and file the flake in the project's tracker after a duplicate check; never retry inside a test, never push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue.

A problem outside this issue's scope becomes a new issue in the project's own tracker, after a duplicate check (`gh issue list --search … -R <repository>`); it never rides along in this pull request. List the issues you file in `newIssues`.

You share the machine with other agents. Use port 0 for every server you start, and stop only processes you started yourself, by their process id, never by name.

Return `handedBack` with `ref`, `pullRequest`, `head` and `ci` `green` once CI on that head is green. Do not merge, and do not launch a review. When no green pull request is possible, after a re-run of the failed jobs ruled out a flake, return `blocked` with `blockedBy` (why) and `unblockSteps` (the exact steps a human must take), and `pullRequest` for one you leave open, else 0. Fields that do not apply are `""`, `0` or `[]`. When you are sent back, correct the record first; redo no work already pushed.
