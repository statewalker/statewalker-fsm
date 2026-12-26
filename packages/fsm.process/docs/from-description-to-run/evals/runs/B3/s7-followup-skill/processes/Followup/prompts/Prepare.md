Prepare the repository of every lane in `lanes`.

For each one:

1. When you have an `add_repo` tool, attach the repository with `access: "push"`. Clone it into `workspace`, in a folder named after the repository (`gh repo clone` or `git clone`; keep a clone that is already there and fetch it), and register the clone when your session has a way to. `checkout` is its absolute path.
2. List its deferred bugs, as `docs/process/README.md` or `docs/agents/issue-tracker.md` (under the folder `docs`) says they are marked: one per line in `deferredBugs`, or `none`.
3. Read its own `PUBLISHING.md`, or its `ci.yml` when it has none, and note how the version pull request is made (`versionPr`), which job publishes (`publishJob`) and how a first publish works, step by step (`firstPublish`). Quote it; add nothing it does not say. When a repository publishes nothing, say so in all three.

A repository you cannot attach or clone has `ready` false and, in `blocker`, what failed and what the human must do. Go on with the others. Start no work on an issue. Name the repository in every `gh` command (`-R <repo>`).

Return `event`: `prepared` when at least one repository is ready, else `noneReady`.
