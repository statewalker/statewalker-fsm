`current` waits on the human. Leave its pull request `issuePr` open, when it has one, and its branch as it is.

Read the issue and the pull request. Then comment once on the issue `current.ref`: `Waiting on human: …`, then the exact steps the human must take, numbered, from `holdSteps` (when there is a pull request, name it and `branchNow`). When a comment of this session already says it, do not post a second one. When the pull request turns out to be merged, say so and give only what is left to do. Name the repository in every `gh` command (`-R <repo>`).

Return `hold`: `ticket` (`current.ref`), `text` as posted (starting with `Waiting on human:`) and `url`. Return `event` `waiting`.
