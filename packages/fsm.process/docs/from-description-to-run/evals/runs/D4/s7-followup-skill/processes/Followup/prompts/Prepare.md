For each repository in lanes: in the cloud, attach it with add_repo and access "push", clone it and register it; use a checkout already in the workspace as it is. List its deferred bugs. Note its release mechanics from its own PUBLISHING.md or ci.yml: the version pull request, the publish job, how a first publish works.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder with the process documents, the brief templates and the checkouts.
- the variable `lanes` (through `read_data`): One lane per repository, lower layers first, each with its issues in order.

## What to produce

- Return the variable `repositories` through `submit_outputs`: Each repository's checkout, deferred bugs and release mechanics. A JSON list of objects with `repo`, `checkout`, `deferredBugs`, `release`.
- Return the variable `event` through `submit_outputs`, one of:
  - `prepared`: The session's preparation covers every lane's repository. It needs `repositories`. The run checks: `vars.lanes.all(l, outputs.repositories.exists(r, r.repo == l.repo && r.checkout != "" && r.release != ""))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
