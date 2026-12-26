For each repository: in the cloud, attach it with add_repo and access "push", clone it and register it. List its deferred bugs. Note its release mechanics from its own PUBLISHING.md or ci.yml: the version pull request, the publish job, how a first publish works. Give every one sessionBranch as its branch.

## What to read

- `sessionBranch` (a start parameter, through `read_data`): The session branch: the one branch name every lane gets.
- the variable `queue` (through `read_data`): The repositories, lowest layer first, each with its issues in order.

## What to produce

- Return the variable `repositories` through `submit_outputs`: Each repository ready for its lane: checkout, branch, deferred bugs and release mechanics. A JSON list of objects with `repo`, `checkout`, `branch`, `deferredBugs`, `mechanics`.
- Return the variable `event` through `submit_outputs`, one of:
  - `prepared`: The session's prepared repositories match the queue. It needs `repositories`. The run checks: `vars.queue.all(q, outputs.repositories.exists(r, r.repo == q.repo))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
