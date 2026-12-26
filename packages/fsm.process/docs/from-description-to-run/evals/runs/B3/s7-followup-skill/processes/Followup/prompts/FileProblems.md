File each entry of `problems` in the tracker of its own `repo`, as `docs/agents/issue-tracker.md` (under the folder `docs`) says.

For each one:

1. Search the repository's open issues for it first. When one already describes it, file nothing: return that issue with `existing` true.
2. Else create an issue from `title` and `detail`.
3. A `flake` with `skippedDeploy` true: comment on its issue that it failed on `main` and skipped a deploy.

Fix nothing and claim nothing. Name the repository in every `gh` command (`-R <repo>`).

Return `filing.issues` with one entry per problem, `title` word for word as given, `ref` as `owner/repo#n`. Return `event` `problemsFiled`.
