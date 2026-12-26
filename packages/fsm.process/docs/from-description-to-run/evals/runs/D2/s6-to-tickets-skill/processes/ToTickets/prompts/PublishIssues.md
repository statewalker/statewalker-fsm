Publish the tickets on trackerRepo of tracker, one issue each, in their order, so each one's blockers already have real identifiers. The title is the ticket's title; the body has these sections:
- `## Parent`: a reference to parentIssue; omit the section when parentIssue is not set.
- `## What to build`: whatToBuild.
- `## Acceptance criteria`: each criterion as `- [ ] ...`.
- `## Blocked by`: a reference to each blocking issue, or `None (can start immediately)`; omit the section when the blockers are set as native edges.
Use the platform's native blocking relationship where it has one; otherwise the `Blocked by` section carries the edges. When parentIssue is set, make each issue its sub-issue. Apply the triageLabel label. Do NOT close or modify any parent issue. If your answer is sent back, correct the issues you created; do not create them again. When the tracker refuses an issue, stop: leave the published issues as they are, neither deleting nor retrying them, and say in publishNote which tickets were published (with their identifiers), which were not, and why.
Return in issues, per ticket: number (the ticket's), id (the created issue, `#101`), blockedBy (the blocking issues' ids), label (as applied), parent (parentIssue, or empty).

## What to read

- `tracker` (a start parameter, through `read_data`): The configured tracker: `local` for local files, or a real tracker's name (github, linear); empty when none was provided.
- `trackerRepo` (a start parameter, through `read_data`): The repository or project of the real tracker the issues go to.
- `triageLabel` (a start parameter, through `read_data`): The triage label the tickets get; empty when no label vocabulary was provided.
- the variable `tickets` (through `read_data`): The tickets in dependency order.
- the variable `parentIssue` (through `read_data`): The existing issue the work comes from, when the reference is one. It may be absent: then go on without it.

## What to produce

- Return the variable `issues` through `submit_outputs`: The published issue of each ticket. A JSON list of objects with `number`, `id`, `blockedBy`, `label`, `parent`.
- Return the variable `publishNote` through `submit_outputs`: Which tickets were published (with their identifiers), which were not, and why. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `published`: The agent's record of the published issues passed the check. It needs `issues`. The run checks: `size(outputs.issues) == size(vars.tickets) && vars.tickets.all(t, outputs.issues.exists(i, i.number == t.number && trim(i.id) != "" && i.label == params.triageLabel && size(i.blockedBy) == size(t.blockedBy) && t.blockedBy.all(b, outputs.issues.exists(j, j.number == b && j.id in i.blockedBy))))`.
  - `publishFailed`: The agent reported that the tracker refused an issue. It needs `publishNote`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The configured issue tracker. is reached with the `gh` command (Bash).
