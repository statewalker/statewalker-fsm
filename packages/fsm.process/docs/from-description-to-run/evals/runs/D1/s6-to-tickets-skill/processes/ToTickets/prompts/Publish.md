Publish the tickets with the tracker's CLI, as the tracker doc says, one issue per ticket in list order, so each can reference the real identifiers of its blockers. Per ticket:
1. Create the issue with its title, the label readyLabel, and a body of these sections: "## Parent" (a reference to sourceIssue; omit the section when it is empty), "## What to build" (whatToBuild), "## Acceptance criteria" (criteria as "- [ ]" items), "## Blocked by" (a reference to each blocking issue, or "None (can start immediately)"; omit it when the blockers are set as native edges).
2. Set its blockers with the platform's native blocking relationship where it has one; otherwise the "Blocked by" section carries them.
3. When sourceIssue is set, make the issue its sub-issue.
Do NOT close or modify any parent issue. When sent back, correct the issues already created; never create one twice. When the tracker refuses an issue, stop and leave the created issues in place: return in published those created, in unpublished the numbers of the other tickets, and in publishProblem what the tracker answered.
Return in published, per ticket in order: number, reference (the issue's identifier), blockedBy (the identifiers of its blocking issues), parent (sourceIssue, or empty) and label.

## What to read

- `tracker` (a start parameter, through `read_data`): The configured tracker: local for local files, else the name of the issue tracker (github, linear); empty when not set up.
- `trackerDoc` (a start parameter, through `read_data`): The path in the repository of the tracker doc, which gives the tracker's operations; empty when there is none.
- `repository` (a start parameter, through `read_data`): The path of the project's repository.
- `readyLabel` (a start parameter, through `read_data`): The triage label put on each published issue.
- the variable `tickets` (through `read_data`): The tickets in dependency order, numbered from 01; blockedBy holds the numbers of the tickets that must complete first.
- the variable `sourceIssue` (through `read_data`): The existing issue the work comes from, as the tracker names it; empty when the source is not an issue.

## What to produce

- Return the variable `published` through `submit_outputs`: On a real tracker, each ticket and its issue: the issue, its blockers, its parent and its label. A JSON list of objects with `number`, `reference`, `blockedBy`, `parent`, `label`.
- Return the variable `unpublished` through `submit_outputs`: The numbers of the tickets with no issue, when publishing stopped. A JSON list of strings.
- Return the variable `publishProblem` through `submit_outputs`: What the tracker answered when publishing stopped. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `published`: The planner's record of the created issues passed the check. It needs `published`. The run checks: `(!has(vars.tickets) || size(outputs.published) == size(vars.tickets) && vars.tickets.all(t, outputs.published.exists(i, i.number == t.number && has(i.blockedBy) && size(i.blockedBy) == size(t.blockedBy) && t.blockedBy.all(b, outputs.published.exists(k, k.number == b && k.reference in i.blockedBy))))) && outputs.published.all(i, trim(i.reference) != "" && has(i.label) && i.label == params.readyLabel && has(i.parent) && (!has(vars.sourceIssue) || i.parent == vars.sourceIssue))`.
  - `publishStopped`: The planner reported that the tracker refused an issue. It needs `unpublished`, `publishProblem`. The run checks: `has(outputs.published) && size(outputs.unpublished) > 0 && outputs.published.all(i, trim(i.reference) != "" && !(i.number in outputs.unpublished)) && (!has(vars.tickets) || size(outputs.published) + size(outputs.unpublished) == size(vars.tickets) && vars.tickets.all(t, t.number in outputs.unpublished || outputs.published.exists(i, i.number == t.number)))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The configured issue tracker and the project repository the agent works in. is reached with the `gh` command (Bash), on the resource the start parameter `repository` names. When it cannot be reached, write nothing and return no event.
