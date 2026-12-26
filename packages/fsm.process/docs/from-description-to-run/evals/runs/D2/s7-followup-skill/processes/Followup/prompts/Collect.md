First read, under projectRoot, docs/process/README.md, docs/process/merging.md, docs/process/prevention.md and docs/agents/issue-tracker.md. Take the issues request names: those linked from the root ticket's comments, or the listed references. For each, check that it is open, has no live claim and is not a duplicate; set the others aside, each with its reason. Group the rest by repository and order the repositories by layer from the table in docs/projects.md, lower layers first. Within a repository put bugs before features, then an issue another builds on before that other, then by issue number. Write issues as owner/repo#n, and return `none` in rootTicket when the human named only a list.

## What to read

- `request` (a start parameter, through `read_data`): What the human names: a root ticket whose comments link the follow-ups, or a list of owner/repo#n references.
- `projectRoot` (a start parameter, through `read_data`): The folder holding docs/ (the process documents, docs/projects.md) and the skill's LANE-BRIEF.md and REVIEWER-BRIEF.md.

## What to produce

- Return the variable `rootTicket` through `submit_outputs`: The root ticket as owner/repo#n, or `none` when the human named only a list. Plain text.
- Return the variable `lanes` through `submit_outputs`: One lane per repository, lower layers first, each with its issues (owner/repo#n) in working order. A JSON list of objects with `repo`, `layer`, `issues`.
- Write the file `set-aside.md`: The issues set aside, each with its reason; `none` when there are none. It has the headings `## Set aside`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `collected`: The session's lanes passed the check. It needs `rootTicket`, `lanes`, `set-aside.md`. The run checks: `size(outputs.lanes) > 0 && outputs.lanes.all(l, size(l.issues) > 0 && l.issues.all(i, i.startsWith(l.repo + "#")) && size(outputs.lanes.filter(m, m.repo == l.repo)) == 1)`.
  - `noneReady`: The session set every issue aside with a reason. It needs `rootTicket`, `set-aside.md`. The run checks: `size(outputs.lanes) == 0`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
