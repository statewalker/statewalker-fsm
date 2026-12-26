The version pull request `releasing.pr` of `releasing.repo` is merged as `versionMerge.mergeSha`. Find out whether npm serves its versions.

1. Wait for the publish job (`releasing.mechanics` names it) on that merge commit, in a background Bash until-loop with a long timeout.
2. Run `npm view <name>@<version> version` for every package of `releasing.packages`. A green job is no proof: `served` is true only when npm answers with that version. Give npm a few minutes before you say no.

Then return `publish` (`repo` as given, every package) and `event`:

- `served`: the job succeeded and npm serves every version.
- `trustMissing`: the publish failed with a 404 for a package that already exists on npm. npm then has no trusted publisher for this repository, and the job holds back that package's dependents too. No code change is needed. `steps` gives the exact `npm trust github …` commands, one for each package held back this way, then: re-run the failed publish job.
- `notServed`: anything else. `steps` says exactly what the human must do.

**A CI flake.** Re-run only the failed jobs. Never retry inside a test, never push an empty commit. Return the flake in `problems` with kind `flake` (`skippedDeploy` true when it failed on `main` and skipped a deploy). Merge, publish and change nothing yourself. Name the repository in every `gh` command (`-R <repo>`).
