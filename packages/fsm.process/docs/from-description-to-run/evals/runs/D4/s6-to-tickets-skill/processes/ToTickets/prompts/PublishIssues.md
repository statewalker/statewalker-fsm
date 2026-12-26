Read docs/agents/issue-tracker.md in the repository for the tracker's operations. Create one issue per ticket, in the tickets' order, so each blocking edge references a real identifier; each issue gets the label in readyLabel, spelled as in triageLabels. Title: the ticket's title. Body, in this template:

## Parent

<reference to sourceIssue; omit this section when sourceIssue is not set>

## What to build

<delivers>

## Acceptance criteria

- [ ] <each criterion>

## Blocked by

- <each blocking issue, or "None (can start immediately)"; omit this section when the blockers are set as native edges>

Use the tracker's native blocking relationship where it has one (edges: native), otherwise the Blocked by section (edges: text); edges is none for a ticket without blockers. When sourceIssue is set, make each issue its sub-issue. Do NOT close or modify any parent issue otherwise. Return in issues, in creation order, what the tracker's output shows; parent is sourceIssue exactly, or empty when it is not set. When sent back, complete the issues already created: never create one twice.

## What to read

- `repository` (a start parameter, through `read_data`): The folder of the project's repository.
- `triageLabels` (a start parameter, through `read_data`): The triage label vocabulary, separated by commas; empty when it was not provided.
- `readyLabel` (a start parameter, through `read_data`): The triage label published issues get.
- the variable `tickets` (through `read_data`): The tickets in dependency order: number (from 1), title, kind, blockedBy (numbers of the blocking tickets), delivers (the end-to-end behaviour it makes work) and acceptance criteria.
- the variable `sourceIssue` (through `read_data`): The identifier of the existing issue the work comes from, on the tracker. It may be absent: then go on without it.

## What to produce

- Return the variable `issues` through `submit_outputs`: One record per published issue, in the order created: the ticket's number, the issue's identifier, the blocking issues' identifiers, how the edges were set, its parent issue (empty when none) and its triage label. A JSON list of objects with `number`, `issue`, `blockedBy`, `edges`, `parent`, `label`.
- Return the variable `event` through `submit_outputs`, one of:
  - `published`: The planner's records of the published issues passed the check. It needs `issues`. The run checks: `size(outputs.issues) == size(vars.tickets) && vars.tickets.all(t, outputs.issues.exists(i, i.number == t.number && trim(i.issue) != "" && size(i.blockedBy) == size(t.blockedBy) && i.label == params.readyLabel))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The configured issue tracker (GitHub, through its gh command). is reached with the `gh` command (Bash).
