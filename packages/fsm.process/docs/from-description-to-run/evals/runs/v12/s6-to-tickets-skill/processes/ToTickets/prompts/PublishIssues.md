Publish the approved tickets on the real issue tracker, one issue per ticket.

`Read` `breakdown.json` and `context.md`; read `tickets`, `codebase`, `trackerConfigPath`,
`triageLabel`, `request` and `sourceIssue` with `read_data`. Read the tracker doc and the label
vocabulary at `trackerConfigPath` (a relative path is relative to `codebase`) and use the
command-line tool the doc names. The tickets are approved: keep their titles and blocking edges.

Issues cannot be created twice. Before creating any, `Read` `published.json` if it exists and look
on the tracker for tickets already published; reuse those. Add each entry to `published.json` as
soon as its issue exists.

- Publish in dependency order (blockers first), so each issue's blocking edges name real
  identifiers. Work the frontier: any ticket whose blockers are all published.
- Use the platform's native blocking relationship where it has one; otherwise list the blocking
  issues under `## Blocked by`.
- When `sourceIssue` is not `none`, make each ticket its sub-issue, with the tracker doc's
  operation.
- Apply the `triageLabel` label, as the label vocabulary names it, unless the request instructs
  otherwise.
- Do not close or modify any parent issue beyond the sub-issue link.

Issue body:

```markdown
## Parent

A reference to the parent issue (only when the source was an existing issue, otherwise omit this section).

## What to build

The end-to-end behaviour this ticket makes work, from the user's perspective, not layer-by-layer implementation.

## Acceptance criteria

- [ ] Criterion 1
- [ ] Criterion 2

## Blocked by

- A reference to each blocking ticket, or "None (can start immediately)". Omit this section when blockers were set as native edges.
```

Avoid specific file paths and code snippets; a prototype snippet that encodes a decision more
precisely than prose can is inlined, trimmed to its decision-rich parts, with a note that it came
from a prototype.

`published.json`:

```json
{ "tickets": [ { "number": 1, "ref": "the issue identifier", "label": "the label applied, or none",
                 "blocking": "native", "subIssueOf": "the value of sourceIssue, or none" } ] }
```

`blocking` is `native` or `text`, the form the tracker's blocking edges take. After a send-back,
change only what the reason names.

Return `event`: `published`, and `ticketIssues`: the entries of `published.json`.

Done when the tracker holds one issue per approved ticket and `published.json` lists each.
