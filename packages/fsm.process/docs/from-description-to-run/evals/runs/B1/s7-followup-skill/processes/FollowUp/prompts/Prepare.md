For each repository in `repositories`:

1. In the cloud, attach it with `add_repo` and `access: "push"`, clone it, and register it. Where the session has no `add_repo`, use the local checkout, or clone the repository.
2. List its deferred bugs, from its own tracker.
3. Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works.

Clone into a lasting place outside this step's folder, which is emptied afterwards. Start no branch and change nothing in the repositories.

Return the variable `prepared`, one entry per repository: `[{ "repo": "owner/repo", "checkout": "<absolute path>", "deferredBugs": ["owner/repo#n: <title>"], "releaseNotes": "<the version pull request, the publish job, and how a first publish works, quoted from the repository's own steps>" }]`. `deferredBugs` is an empty list when there is none. When a repository cannot be attached or cloned, return nothing.
