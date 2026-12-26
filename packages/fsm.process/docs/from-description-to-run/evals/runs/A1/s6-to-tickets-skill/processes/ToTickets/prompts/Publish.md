Publish the approved `tickets` to the tracker `tracker`, project `project`. When `trackerDoc` is not
empty, Read it first and use its operations. Name the project in every command (on GitHub:
`gh … -R <project>`, or the project's path in `gh api`).

**When the previous visit ended with a record sent back**, create nothing: read the issues back from
the tracker and correct only the record.

Otherwise create one issue per ticket, one after another in the order of their numbers, so that each
one's blockers already have identifiers. For each ticket:

1. The title is the ticket's `title`. The body has these sections, from the ticket's own words:
   - `## Parent`: a reference to `sourceIssue`; leave the section out when `sourceIssue` is empty.
   - `## What to build`: `delivers`, then `snippet` when it is not empty, noting briefly that it came
     from a prototype.
   - `## Acceptance criteria`: each of `criteria` as `- [ ] …`.
   - `## Blocked by`: only when `nativeBlocking` is false: a reference to each blocking issue, or
     "None (can start immediately)".
2. Apply the label `readyLabel` when `applyLabel` is true.
3. When `nativeBlocking` is true, set each blocker with the tracker's native blocking relationship.
4. When `sourceIssue` is not empty, make the issue its sub-issue.

Do NOT close or modify any parent issue: no edit, comment, label or state change on `sourceIssue`.
Adding a sub-issue is the only link to it.

When the tracker refuses something, do not repeat what it already accepted and do not undo it: stop
and report what it holds.

Return the variable `published`: one entry per issue you created, in the order you created them:
`number` (the ticket's), `id` (`#12`), `blockedBy` (the identifiers you set), `edgesAs` (`native`,
`text`, or `none` when the ticket has no blockers), `labels` (those applied) and `parent` (`sourceIssue`
as given when the issue is its sub-issue, else an empty string). Return `event`: `published` when every
ticket has its issue, edges, label and parent, or `partlyPublished` when the tracker refused any part.
