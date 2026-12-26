Publish the approved `tickets` to the issue tracker in `tracker`, one issue per ticket, one after another in list order (blockers first), so each can name the real identifiers of its blockers. Work as the tracker doc says (`tracker.operations`, a path or the text itself) and name `tracker.location` in every command.

**When you are sent back for your record** (the previous visit is described above), create and change nothing: read the tracker again and correct the record you return.

Before the first issue, settle how the edges are set: native blocking links when the tracker has them (`tracker.nativeBlocking`, or the tracker doc when it is missing), otherwise text.

For each ticket:
1. Create the issue with the ticket's `title` and this body, taken from the ticket as approved:

   ```
   ## Parent

   <reference to the issue in sourceIssue; omit this section when sourceIssue is empty>

   ## What to build

   <delivers>

   ## Acceptance criteria

   - [ ] <each acceptance criterion>

   ## Blocked by

   - <reference to each blocking issue, or "None (can start immediately)"; omit this section when the edges are native>
   ```

   Do not add file paths or code of your own.
2. Apply the `ready-for-agent` label, unless `labelInstruction` says otherwise: then follow it. Use labels of `labelVocabulary`.
3. With native links, link each issue in its `blockedBy`.
4. When `sourceIssue` is not empty, make the new issue its sub-issue.

Do NOT close or modify any parent issue: apart from the sub-issue link, its title, body, labels and state stay as they are.

When the tracker refuses a ticket (its creation, its label or one of its links), stop there: do not retry, do not go on to the next, and leave the issues already created.

Return:
- `edges`: `native` or `text`.
- `createdIssues`: one entry per ticket fully published, in order: `number` and `title` (the ticket's), `id` (the issue's identifier as the tracker gives it), `url`, `blockedBy` (the ids of its blocking issues, an empty list when none), `labels` (those it has now), `parent` (`sourceIssue` exactly as given, or an empty string).
- `event`: `issuesPublished` when every ticket is published. After a refusal `ticketRefused`, with `refusedTicket` (`number`, `title`, `reason` in the tracker's own words, and `id` when its issue exists but its label or a link was refused) and `notAttempted` (`number` and `title` of every later ticket, an empty list when none).
