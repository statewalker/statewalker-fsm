Publish the approved `tickets` as issues of `project` in the tracker named by `tracker`, one issue per ticket.

If the previous visit ended with a record that failed its check, create nothing: read the issues again in the
tracker, correct the record and return it.

Otherwise:

1. When `trackerDoc` is not empty, Read it: it says how this tracker creates, labels, links and nests issues.
   Use the tracker's CLI and name the project in every command (on GitHub: `gh … -R <project>`).
2. Look at the open issues first: a ticket that already has an issue with the same title and the same text,
   from an interrupted run, is not created again.
3. Create the issues in the tickets' order, one at a time, so that the blockers' identifiers exist when a
   later ticket names them. Give each the label `readyLabel`. The ticket's title is the issue's title; its
   body is:

   ```markdown
   ## Parent

   #<sourceIssue>

   ## What to build

   <delivers>

   ## Acceptance criteria

   - [ ] <each criterion>

   ## Blocked by

   - #<the identifier of each blocking issue>
   ```

   Leave out `## Parent` when `sourceIssue` is empty. Leave out `## Blocked by` when `nativeBlocking` is true;
   when it is false and nothing blocks the ticket, write "None (can start immediately)" there.
4. When `nativeBlocking` is true, set each blocking edge with the tracker's own blocking relationship.
5. When `sourceIssue` is not empty, make each new issue its sub-issue. Do NOT close or modify that parent
   in any other way: no edit, no label, no comment.

When the tracker refuses something, stop there: leave the issues already created as they are, and do not
try the later tickets.

Return the variables:

- `event`: `published` when every ticket has its issue, with its label, edges and parent; `stopped` when the tracker
  refused something.
- `issues`: one record per issue that exists, in creation order: `number` (the ticket's number), `id` (the
  issue's identifier, without `#`), `parent` (`sourceIssue`, or an empty string), `label`, `blockedBy` (the
  identifiers of the blocking issues, without `#`) and `edges` (`native` when `nativeBlocking` is true, `text`
  otherwise). Return an empty list when none was created.
- `publishProblem`: only with `stopped`: which ticket the tracker refused, and why, in one sentence.
