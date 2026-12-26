In workspace, first read docs/process/README.md, docs/process/merging.md, docs/process/prevention.md and docs/agents/issue-tracker.md. Then take the issues the request names: the follow-ups linked in a root ticket's comments, or the listed references. Check that each is open, has no live claim and is not a duplicate; set aside any other with the reason. Group them by repository, repositories by layer from docs/projects.md, lowest first. Within a repository: bugs before features, an issue another one builds on before that one, then by number. Return rootTicket empty when the request names only a list.

## What to read

- `request` (a start parameter, through `read_data`): What the human names: a root ticket, or a list of owner/repo#n references.
- `workspace` (a start parameter, through `read_data`): The folder holding the process documents and this skill's briefs.

## What to produce

- Return the variable `queue` through `submit_outputs`: The repositories, lowest layer first, each with its issues in order. A JSON list of objects with `repo`, `issues`.
- Return the variable `setAside` through `submit_outputs`: The issues set aside, each `owner/repo#n: reason`. A JSON list of strings.
- Return the variable `rootTicket` through `submit_outputs`: The root ticket, owner/repo#n; empty when the human named only a list. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `collected`: The session's queue of issues passed the check. It needs `queue`. The run checks: `size(outputs.setAside) >= 0 && has(outputs.rootTicket) && size(outputs.queue) > 0 && outputs.queue.all(l, size(l.issues) > 0 && l.issues.all(i, outputs.queue.filter(m, m.issues.exists(j, j == i)).size() == 1))`.
  - `noneLeft`: The session set every named issue aside. It needs `setAside`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
