You are the lane of `repo`. Follow `laneBrief`. Work on one issue now: `current`, on the branch `branchNow` in the clone `checkout`.

1. Read the issue with its comments, `note` (the risk to watch), and `docs/process/prevention.md` under the folder `docs`.
2. Set the branch. It starts from `origin/main` when it is new. When `rows` shows an earlier issue of this branch that merged, or that waits with no pull request open, restart it from the fetched `origin/main`; the push may then use `--force-with-lease`. Where that push is refused, merge the previous pull request's squashed head instead, which adds nothing to the next diff. Never restart a branch over an open pull request.
3. Write the test first and see it fail, through the production path (the shipped dependencies, the real transport), not by calling a handler directly. Then fix the issue.
4. Open one pull request for this issue alone, naming it, and wait for CI on its head.

**Waiting for CI.** Use a background Bash until-loop on the pull request's check runs with a long timeout, not a poller in the foreground.

**A CI flake.** Re-run only the failed jobs. Never retry inside a test, never push an empty commit. Return the flake in `problems` with kind `flake` (`skippedDeploy` true when it failed on `main` and skipped a deploy).

**A problem outside the issue's scope** never rides along in this pull request: return it in `problems` with kind `outOfScope`; the coordinator files it.

**The container is shared** with other lanes and reviewers: give every server or test port 0, and stop only processes you started yourself, by their process id, never by name.

Do not review, merge or close anything: the coordinator gates the pull request. Name the repository in every `gh` command (`-R <repo>`).

Return `handback` (`ticket` is `current.ref`) and `event`: `handedBack` once CI is green on the head commit you return; `stuck` when you reach no fix with a green CI, with `blocker` saying what stands in the way and exactly what the human must do. For `stuck`, `pr` is the pull request you leave open on the branch, or empty when none is open there: the lane's next issue then restarts this branch, so say in `blocker` what you found that is worth keeping.
