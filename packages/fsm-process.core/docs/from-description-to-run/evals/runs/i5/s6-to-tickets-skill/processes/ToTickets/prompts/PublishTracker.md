Publish the approved tickets on the tracker. First read the tracker doc at `tracker.doc` (with
`Read`): it says how to create an issue, how to set a native blocking relationship and how to make a
sub-issue. Work in the directory that holds the doc, with `Bash`.

Read the tickets from `tickets.json`; `order` gives each ticket's id (`T…`), its number (`01`, …) and
its blockers' numbers, in dependency order. Publish one issue per ticket in that order (blockers
first), so each ticket's blockers already have real issue ids:

- the body follows this template, in Markdown: `## Parent` (`#<parentIssue>`, only when
  `parentIssue` is given), `## What to build`, `## Acceptance criteria` (`- [ ] …`), and
  `## Blocked by` only when the tracker has no native blocking relationship;
- use the native blocking relationship when the tracker has one;
- when `parentIssue` is given, make each issue its sub-issue;
- apply the triage label `tracker.readyLabel` (`ready-for-agent` when not given).

Do NOT close or modify the parent issue or any issue you did not create. Avoid file paths and code
snippets in the issues.

Write `published.md`: one line per ticket, `<number> -> #<issue id> <title>`, and return `issueIds`,
the created issue ids in ticket order. When the tracker doc cannot be read or an issue cannot be
created, write nothing: the step fails.
