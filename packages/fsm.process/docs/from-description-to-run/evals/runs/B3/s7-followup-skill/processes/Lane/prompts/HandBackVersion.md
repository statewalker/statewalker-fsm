The lane's issues are done. Its last step: hand back the version pull request of `repo`.

1. Find it as `mechanics` says it is made (often titled "Version Packages", opened by a workflow after a merge to `main`). Wait for that workflow first. When the merged changes of `rows` release nothing, or the repository publishes nothing, return `event` `noVersion` and say why in `why`.
2. Wait for CI on its head commit.
3. List every package it releases, with its new version. `published` is false when `npm view <name>` does not know the package at all.

**Waiting for CI.** Use a background Bash until-loop on the pull request's check runs with a long timeout, not a poller in the foreground.

**A CI flake.** Re-run only the failed jobs. Never retry inside a test, never push an empty commit. Return the flake in `problems` with kind `flake` (`skippedDeploy` true when it failed on `main` and skipped a deploy).

Do not merge it: the coordinator gates it and merges it. Name the repository in every `gh` command (`-R <repo>`).

Return `version` and `event` `versionReady` once CI is green on the head commit you return.
