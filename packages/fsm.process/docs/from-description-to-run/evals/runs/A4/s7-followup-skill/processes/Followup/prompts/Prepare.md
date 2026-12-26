Prepare each repository named in `issues`. For each one:

1. Attach it with push access and get a checkout in `workspace`, in a folder named after the repository (`<workspace>/<repo>`). In a cloud session with an `add_repo` tool, call it with `access: "push"` first, and register the clone. Otherwise clone it with `gh repo clone <owner/repo> <workspace>/<repo>`; when the folder is already a clone of it, run `git fetch` there instead.
2. List its deferred bugs: the open issues its tracker marks as deferred (`gh issue list -R <owner/repo> --state open --label deferred --json number,title`).
3. Read how it releases, in its own `PUBLISHING.md`, else in its `ci.yml`: the version pull request, the publish job, how a first publish works.

Do not start on any issue, and do not create the branch `sessionBranch`: the lanes do.

Return `repositories`, one entry per repository that has an issue:

- `repository`: `owner/repo`.
- `checkout`: the absolute path of its checkout.
- `deferredBugs`: each as `#n title`; `[]` when there is none.
- `versionPullRequest`: how its version pull request is made and recognised, in one or two sentences.
- `publishJob`: the publish job's name, its workflow file and what triggers it.
- `firstPublish`: the repository's own steps for the first publish of a new package.
- `problem`: an empty string; or, when the repository cannot be attached or cloned, what went wrong and what a human must do. The other fields may then be empty strings.
