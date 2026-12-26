Prepare the repository of every entry of `lanes`:

1. Attach it: in a cloud session, with the `add_repo` tool and `access: "push"`; without that tool, clone it with
   `gh repo clone <owner/repo> <checkouts>/<name>` (`checkouts` is an input variable; keep a clone that is already
   there), and register it when the workspace's documents say how.
2. List its deferred bugs: open issues its tracker marks as deferred, one line each (`#n title`).
3. Read its own `PUBLISHING.md`, else its `ci.yml`, for its release mechanics.

Name the repository with `-R <owner/repo>` in every `gh` command, and change nothing in it.

Return `repos`, one entry per lane: `repo`, `checkout` (the clone's absolute path), `deferredBugs` (empty when none),
`versionPullRequest` (how its version pull request comes to be), `publishJob` (its name and when it runs) and
`firstPublish` (the repository's own steps for a first publish, complete enough for a human to follow).
Return `event` `prepared`, or `unreadable` when a repository cannot be attached.
