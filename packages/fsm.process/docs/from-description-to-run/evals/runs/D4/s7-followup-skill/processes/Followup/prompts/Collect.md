First read docs/process/README.md, docs/process/merging.md, docs/process/prevention.md and docs/agents/issue-tracker.md in the workspace. Collect the issues the request names: a root ticket's comments link its follow-ups, or the request lists owner/repo#n references. Return rootTicket (empty when only a list was given). Check that each issue is open, has no live claim and is not a duplicate; put one that fails in setAside with the reason. Group the others by repository, and order the repositories by layer from the project table in docs/projects.md, lower layers first. Within a repository: bugs before features, then an issue another builds on before that other, then by issue number. Write issues as owner/repo#n, and list in the lane's dependencies each issue that builds on another of the lane (issue, on). When every issue is set aside, return lanes as an empty list. In setAside, waits is true for an issue already left Waiting on human; humanNeeded is true when any is.

## What to read

- `request` (a start parameter, through `read_data`): What the human names: a root ticket, or a list of owner/repo#n references.
- `workspace` (a start parameter, through `read_data`): The folder with the process documents, the brief templates and the checkouts.

## What to produce

- Return the variable `rootTicket` through `submit_outputs`: The root ticket (owner/repo#n), empty when the human named only a list. Plain text.
- Return the variable `lanes` through `submit_outputs`: One lane per repository, lower layers first, each with its issues in order. A JSON list of objects with `repo`, `layer`, `issues`, `dependencies`.
- Return the variable `setAside` through `submit_outputs`: The issues set aside, each with its reason. A JSON list of objects with `issue`, `reason`, `waits`.
- Return the variable `humanNeeded` through `submit_outputs`: Whether an issue set aside or a lane waits on the human. true or false.
- Return the variable `event` through `submit_outputs`, one of:
  - `collected`: The session's ordered lanes passed the check. It needs `lanes`. The run checks: `has(outputs.humanNeeded) && has(outputs.rootTicket) && has(outputs.setAside) && size(outputs.lanes) > 0 && outputs.lanes.all(l, size(l.issues) > 0 && size(outputs.lanes.filter(m, m.repo == l.repo)) == 1 && l.issues.all(i, size(l.issues.filter(j, j == i)) == 1 && size(outputs.lanes.filter(m, i in m.issues)) == 1 && !(has(outputs.setAside) && outputs.setAside.exists(a, a.issue == i))))`.
  - `nothingOpen`: The session set every named issue aside. It needs `setAside`. The run checks: `has(outputs.humanNeeded) && has(outputs.rootTicket) && has(outputs.lanes) && size(outputs.lanes) == 0`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
