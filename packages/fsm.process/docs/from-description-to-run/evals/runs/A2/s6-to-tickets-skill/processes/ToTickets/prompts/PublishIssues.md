Publish the approved `tickets` as issues of `trackerProject` on `tracker`. When `trackerDoc` is given, read it first and use its operations; else use the tracker's own command-line tool. Name the project in every command (`gh … -R <trackerProject>`).

The user approved these tickets: publish them as they are, without rewording, merging or adding any.

First list the project's issues. When the previous visit ended with a record to correct, or an issue of these tickets is already there, create nothing a second time: read back what the tracker holds and go on from it.

1. Create one issue per ticket, in the order of `number`, so that each blocker exists before the tickets it blocks. The title is the ticket's `title`. The body has these sections:

   - `## Parent`: a reference to `sourceIssue`. Leave the section out when `sourceIssue` is empty.
   - `## What to build`: `delivers`, then `snippet` when there is one.
   - `## Acceptance criteria`: one `- [ ]` line per entry of `criteria`, then one for `demo`.
   - `## Blocked by`: only when `nativeBlocking` is false: one line per blocking issue with its id, or "None (can start immediately)".

2. When `applyReadyLabel` is true, apply the label `readyLabel`; else apply no triage label.
3. When `nativeBlocking` is true, set each blocking edge with the tracker's native relationship.
4. When `sourceIssue` is not empty, make each issue its sub-issue. Never close, edit, label or comment on that parent, or on any other issue that was there before.

Then read the issues back from the tracker and return the variable `issues`, one entry per issue: `number` (the ticket's), `id` as the tracker writes it (`#12`), `url`, `blockedBy` (the ids of the issues that block it), `linkedAs` (`native`, `text`, or `none` when nothing blocks it), `parent` (exactly the value of `sourceIssue`, or an empty string) and `labels`.

Return `event`: `published`. When the tracker refuses something and trying once more does not help, stop there, undo nothing, and return `partlyPublished` with `issues` listing what the tracker holds (an empty list when nothing) and `problem` saying what it refused and what is left undone.
