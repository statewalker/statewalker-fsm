Prepare the repository of each lane in `lanes`.

For each one:

1. Attach it with push access (`add_repo` with `access: "push"` where the session has that tool), clone it into a folder of its own under `workspace` (`gh repo clone <repo> <folder>`; keep a clone that is already there), and register it as `docs/process/README.md` under `docs` says.
2. List its deferred bugs: one line each in `deferredBugs`.
3. Read its own `PUBLISHING.md`, or `ci.yml` when it has none, and write in `release` how its version pull request comes about, what the publish job is called, and how a first publish works. Ask `npm view <package> version` for each package it publishes; `firstPublish` lists those npm has never served.

Return in `repositories` one `{ repo, checkout, branch, deferredBugs, release, firstPublish }` per repository: `checkout` its absolute path, `branch` the session branch, one name per repository. Do not create or push the branch.

A repository you cannot attach or clone: list each of its issues in `unattached` as `{ ref, reason }`, release the claim on each, and go on with the others. Else `unattached` is `[]`.

Return `event`: `prepared`, or `nothingToDo` with `repositories` empty when none could be attached.
