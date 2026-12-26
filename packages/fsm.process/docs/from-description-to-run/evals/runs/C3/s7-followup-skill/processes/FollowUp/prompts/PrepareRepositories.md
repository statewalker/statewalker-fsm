Prepare each repository of `plan`, all of them:

1. When `inCloud` is true, attach it with `add_repo` and `access: "push"` (without that tool: check push access with `gh repo view <repository> --json viewerPermission`). Clone `<gitHost>/<repository>` into `<checkoutsDir>/<repository>`, or fetch when it is there already, and register it the way `docs/process/README.md` in `rootRepo` says.
2. List its deferred bugs in `deferredBugs`, one text each with its reference.
3. Read its own `PUBLISHING.md`, else `ci.yml`, and write `mechanics`: how its version pull request appears, what its publish job is called and what starts it, the exact steps of a first publish (a human's: the first version, then the npm trusted publisher). Say "no release" when it publishes nothing.

A repository is `ready: true` with its `checkout` (absolute path) and `mechanics`. One you cannot attach, clone or register is `ready: false` with its `problem`; go on with the others. Then, for each of its issues in `plan`, post one comment `Waiting on human: <problem>. <the exact access or step needed>` and add `{ "ref", "reason", "steps", "comment": <the comment's link> }` to `unreachable`. When you are sent back, read the comments again; never post one twice.

Return `event`: `prepared` when at least one repository is ready, else `noRepositoryReady`.
