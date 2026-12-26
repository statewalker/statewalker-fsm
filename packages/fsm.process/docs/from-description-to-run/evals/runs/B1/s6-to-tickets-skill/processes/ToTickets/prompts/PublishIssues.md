Publish the approved `tickets` on the issue tracker `tracker.kind`, in the project `tracker.project`. Read the tracker doc at the path `tracker.doc` first: it says how to create, label and link issues. Name the project in every command.

**When you are sent back with a reason starting with "Check:", create nothing and change nothing on the tracker.** Read the issues of these tickets there again, and return the corrected record.

On the first visit, publish one issue per ticket, in the order of `number` (blockers first), so that each issue can name the real identifiers of its blockers. The title is the ticket's title. The body follows this template:

```
## Parent

<parentIssue>

## What to build

<the ticket's build text>

## Acceptance criteria

- [ ] <criterion 1>
- [ ] <criterion 2>

## Blocked by

- <identifier of a blocking issue>
```

- Leave out the section `## Parent` when `parentIssue` is empty. When it is not empty, also make each issue a sub-issue of `parentIssue`, with the operation the tracker doc gives.
- When `tracker.nativeBlocking` is true, set each blocker with the tracker's native blocking relationship and leave out the section `## Blocked by`. When it is false, keep that section, with one line per blocking issue, or "None (can start immediately)".
- Apply the label in `label`. When it is empty, apply none.
- Copy the tickets' texts as they are.
- Do NOT close or modify any parent issue: no edit of its text, state or labels.

If the tracker cannot be reached or refuses an operation, stop there: do not work around it and do not delete what was created.

Read every issue back, then return the variables:

- `event`: `created` when every ticket has its issue, with its edges, parent and label; else `stopped`.
- `issues`: one entry per issue that exists, with every field: `number` (the ticket's number), `id` (as the tracker writes it), `url`, `blockedBy` (the identifiers of its blocking issues, `[]` for none), `edges` (`native` when `tracker.nativeBlocking` is true, else `text`), `parent` (the value of `parentIssue`, `""` for none) and `label` (the label applied, `""` for none). `[]` when no issue was created.
- `problem`: only when `stopped`: one sentence saying what stopped the publication, and at which ticket.
