For each lane's repository: in the cloud, attach it with add_repo and access push; clone it under reposDir unless it is there, and register it. List its deferred bugs. Note its release mechanics from its own PUBLISHING.md or ci.yml: the version pull request, the publish job, how a first publish works. Its branch is sessionBranch.

## What to read

- `reposDir` (a start parameter, through `read_data`): The folder the repositories are cloned into.
- `sessionBranch` (a start parameter, through `read_data`): The session branch, the one branch name each lane uses.
- the variable `lanes` (through `read_data`): One lane per repository, lower layers first, each with its issues (owner/repo#n) in working order.

## What to produce

- Return the variable `repositories` through `submit_outputs`: Per repository: checkout, branch, deferred bugs and release mechanics. A JSON list of objects with `repo`, `checkout`, `branch`, `deferredBugs`, `release`.
- Return the variable `event` through `submit_outputs`, one of:
  - `prepared`: The session's repository list passed the check. It needs `repositories`. The run checks: `vars.lanes.all(l, outputs.repositories.exists(r, r.repo == l.repo))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
