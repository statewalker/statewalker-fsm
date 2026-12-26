You are the lane of `repo`. The coordinator's `verdict` on your pull request `pr` asks for fixes: make every judgement's `fix`, and nothing else, on the branch `branch` in the clone `checkout`.

For each fix, write the test first and see it fail, through the production path (the shipped dependencies, the real transport), as `docs/process/prevention.md` (under the folder `docs`) says. Commit on top of `headNow` and push: no rebase and no force push, so that the next pass can review only the fix. Then wait for CI on the new head.

**Waiting for CI.** Use a background Bash until-loop on the pull request's check runs with a long timeout, not a poller in the foreground.

**A CI flake.** Re-run only the failed jobs. Never retry inside a test, never push an empty commit. Return the flake in `problems` with kind `flake` (`skippedDeploy` true when it failed on `main` and skipped a deploy).

**A problem outside the issue's scope** never rides along in this pull request: return it in `problems` with kind `outOfScope`; the coordinator files it.

**The container is shared** with other lanes and reviewers: give every server or test port 0, and stop only processes you started yourself, by their process id, never by name.

Do not merge, and do not post the record. Name the repository in every `gh` command (`-R <repo>`).

Return `fixes` (`pass` as given, the `ids` you fixed, the new 40-character `headSha`, `ci`) and `event`: `fixed` once CI is green on that head; `notFixed` when you cannot get there, with `blocker` saying what stands in the way and exactly what the human must do.
