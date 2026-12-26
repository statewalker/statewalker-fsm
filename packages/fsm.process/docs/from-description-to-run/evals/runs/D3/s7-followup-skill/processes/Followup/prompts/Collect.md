First read docs/process/README.md, docs/process/merging.md, docs/process/prevention.md and docs/agents/issue-tracker.md in the workspace. Then collect the issues the request names; for a root ticket, those its comments link. For each check that it is open, has no live claim and is not a duplicate; set aside one that fails, with the reason. Group the rest by repository, ordering repositories by layer from docs/projects.md, lower layers first. Within a repository: bugs before features; an issue another builds on before that other one; then by issue number. In each lane's notes give per-issue notes: the risk to watch, or `first publish needed`.

## What to read

- `request` (a start parameter, through `read_data`): What the human names: a root ticket whose comments link the follow-ups, or a list of owner/repo#n references.
- `workspace` (a start parameter, through `read_data`): The folder holding the process documents (docs/), the skill's templates (skill/) and the checkouts (repos/).

## What to produce

- Return the variable `lanes` through `submit_outputs`: One lane per repository, lower layers first: repo, its ordered issue references, and per-issue notes. A JSON list of objects with `repo`, `issues`, `notes`.
- Return the variable `setAside` through `submit_outputs`: The issues set aside, each with its reason, one per line; `none` when there are none. Plain text.
- Return the variable `rootTicket` through `submit_outputs`: The root ticket's owner/repo#n reference; `none` when the human named a list of issues. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `collected`: The session's ordered lanes passed the check. It needs `lanes`, `setAside`, `rootTicket`. The run checks: `size(outputs.lanes) > 0 && outputs.lanes.all(l, size(l.issues) > 0 && outputs.lanes.filter(m, m.repo == l.repo).size() == 1)`.
  - `allSetAside`: The session set every issue aside with a reason. It needs `setAside`, `rootTicket`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
