For each repository of lanes: in the cloud, attach it with add_repo and access "push"; clone it into the workspace folder unless it is there already, and register it. List its deferred bugs. Note its release mechanics from its own PUBLISHING.md or ci.yml: the version pull request, the publish job, how a first publish works. Return one entry of prepared per repository, its checkout as a path inside the workspace folder.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder holding the checkouts of the repositories.
- the variable `lanes` (through `read_data`): One lane per repository in layer order, lowest first, each with its ordered issues and their notes.

## What to produce

- Return the variable `prepared` through `submit_outputs`: Each repository's checkout (a path inside workspace), deferred bugs and release mechanics. A JSON list of objects with `repository`, `checkout`, `deferredBugs`, `releaseMechanics`.
- Return the variable `event` through `submit_outputs`, one of:
  - `prepared`: The session prepared every repository. It needs `prepared`. The run checks: `vars.lanes.all(l, outputs.prepared.exists(p, p.repository == l.repository && trim(p.checkout) != "" && trim(p.releaseMechanics) != ""))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
