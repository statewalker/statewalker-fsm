Checkpoint the root ticket `rootTicket`.

Read with `read_data`: `rootTicket`, `laneResults`, `setAsideIssues`, `orderedLanes`, `missingBriefs`,
`issueTrackerDoc`, `handoffsDoc`. In the session's root repository, Read the file `issueTrackerDoc`
names (section "Checkpoints", for the comment's form) and the file `handoffsDoc` names (section "When to
write a note"). Read the root ticket with the `gh` CLI or the session's GitHub tools.

Build the waiting list from what the run holds:

- every issue, pull request or release that `laneResults` shows waiting on human, with its exact steps;
- when `missingBriefs` is not empty, nothing was claimed or started: one entry per issue of
  `orderedLanes`, its `item` the issue's reference, its `steps` to supply the named brief file and run again.

Write `progress-comment.md`:

- a line starting `Progress:`;
- a table of issue → pull request → release (a header row even when no issue has a pull request);
- one `Waiting on human:` line per waiting entry, naming its `item` word for word, with the steps;
- each entry of `setAsideIssues`, with its issue and its reason word for word;
- each file of `missingBriefs` by name.

A problem outside an issue's scope that you come across and no issue holds yet: search the project's own
tracker for a duplicate, then file it as a new issue; list it in the comment.

Post the file's text as one comment on the root ticket. When this run already posted it (a repeated
visit), edit that comment; post no second one.

Then decide, by the handoffs document, what is left that the issues (with their comments) can't hold.

Return:

- `waitingList`: `[{ "item", "steps" }]` in the order of the numbered list; `[]` when nothing waits;
- `unheld`: one sentence per thing the issues can't hold; `[]` when they hold it all;
- `wayfinder`: `true` when the root ticket is a Wayfinder ticket;
- `checkpointUrl`: the posted comment's URL;
- `event`: `checkpointed`.

When the previous visit was sent back, change only what the reason names.

Done when the root ticket has the `Progress:` comment with the table and the `Waiting on human:` lines,
and what the issues can't hold is listed.
