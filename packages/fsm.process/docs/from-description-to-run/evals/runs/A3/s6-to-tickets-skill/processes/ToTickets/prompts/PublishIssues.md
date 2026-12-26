Publish the approved `tickets` on the tracker `tracker`, project `trackerRepo`: one issue per ticket.

First, before writing anything, learn how this tracker works: read the document at `trackerDoc` when it is set. Decide `blocking`: `native` when the tracker has a blocking relationship of its own, else `text`.

Then create the issues in the order of `tickets` (blockers come first), so that each one can refer to the real identifiers of its blockers. Name the project in every command (on GitHub, `gh … -R <trackerRepo>`). For each ticket:

1. Create the issue, its title the ticket's `title`, its body in this shape:

   ```markdown
   ## Parent

   <the parent issue, #12; leave this section out when `parent` is empty>

   ## What to build

   <the ticket's `delivers`, then its `snippet` when it has one>

   ## Acceptance criteria

   - [ ] <each of the ticket's `criteria`>

   ## Blocked by

   - <each blocking issue, #13; "None (can start immediately)" when there is none; leave this whole section out when `blocking` is `native`>
   ```

   Keep the ticket's words. A body you write to a file first goes in `scratch/` of your working folder. Give the issue the label `readyLabel` when `labelTickets` is true, no label when it is false.
2. When `parent` is not empty, make the issue a sub-issue of it.
3. When `blocking` is `native`, link each blocker with the tracker's own relationship.

Do not close or modify the parent issue: its text, labels and state stay as they are, and it gets no comment. The sub-issue link is all that touches it.

Return the variables:

- `issues`: one object per issue that exists, in the order of `tickets`: `number` (the ticket's number), `id` (the issue's identifier, in the form `#13`), `parent` (exactly the value of the variable `parent`, an empty string when there is none), `blockedBy` (the identifiers of the issues that block it, native or listed in its text), `labels` (the labels it carries);
- `blocking`: `native` or `text`;
- `event`: `published` when every ticket has its issue. When some cannot be created, stop there, leave the issues that exist as they are, and return `incomplete` with `problem`: one or two sentences for the user saying what stopped you.

When you were sent back, the issues already exist: read them on the tracker, add only a link or a label that is missing, and correct the record. Never create an issue twice.
