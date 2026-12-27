First read, in the processRepo folder, docs/process/README.md, docs/process/merging.md, docs/process/prevention.md and docs/agents/issue-tracker.md. Then find the issues the request names: the follow-ups linked in the comments of the root ticket, or the listed owner/repo#n references. Check that each is open, has no live claim and is not a duplicate. Group them by repository and order the repositories by layer from docs/projects.md, lowest first. Within a repository order bugs before features, then an issue another one builds on before that one, then by number. Give each issue a note: the risk to watch, or "first publish needed", or an empty text. Return lanes, each with its layer number. Return in namedTicket the root ticket the request names (owner/repo#n), or an empty text when it names only a list: never guess or create one. Return in asideLines one line for each issue set aside with its reason (empty when none).

## What to read

- `request` (a start parameter, through `read_data`): What the human names: the root ticket whose comments link the follow-ups, or a list of owner/repo#n references.
- `processRepo` (a start parameter, through `read_data`): The checkout of the root project, holding docs/projects.md, docs/process/ and docs/agents/.

## What to produce

- Return the variable `lanes` through `submit_outputs`: One lane per repository in layer order, lowest first, each with its ordered issues and their notes. A JSON list of objects with `repository`, `issues`, `layer`.
- Return the variable `namedTicket` through `submit_outputs`: The root ticket the request names, owner/repo#n; an empty text when it names only a list. Plain text.
- Return the variable `asideLines` through `submit_outputs`: One line per issue set aside, with its reason; an empty text when none. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `collected`: The session's ordered lanes passed the check. It needs `lanes`. The run checks: `has(outputs.asideLines) && has(outputs.namedTicket) && (outputs.namedTicket == "" || outputs.namedTicket.contains("#")) && size(outputs.lanes) > 0 && outputs.lanes.all(l, size(l.issues) > 0 && size(outputs.lanes.filter(m, m.repository == l.repository)) == 1)`.
  - `nothingToResolve`: The session set every named issue aside. It needs `asideLines`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
