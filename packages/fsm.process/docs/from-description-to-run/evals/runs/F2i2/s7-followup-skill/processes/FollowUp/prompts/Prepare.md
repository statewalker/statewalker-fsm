For each lane in `lanes`:

1. Attach its repository. In the cloud: `add_repo` with `access: "push"`, clone it, register it. Elsewhere: use the checkout or remote `docs/projects.md` gives for it, or clone it into a folder next to that checkout. The clone must be able to push.
2. List its deferred bugs: the open issues its tracker labels as deferred bugs (`gh issue list -R <owner/repo> --label deferred-bug`, or the label `docs/agents/issue-tracker.md` names). None is an empty list.
3. Read its release mechanics in its own `PUBLISHING.md` or `ci.yml`: how the version pull request appears, which job publishes, how a first publish works.

Return `repositories`, one entry per lane: `{ "id": the lane's id, "checkout": the clone's absolute path, "deferredBugs": [], "release": the mechanics in a few sentences }`, and `event`: `prepared`.

Change nothing in the repositories.
