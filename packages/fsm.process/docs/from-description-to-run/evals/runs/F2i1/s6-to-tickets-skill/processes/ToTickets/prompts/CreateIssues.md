Publish the approved `tickets` to the issue tracker `trackerDoc` describes, with the operations it gives, naming its project in every command.

Tickets recorded in `published` already exist: never create them again. When the last visit ended without a record, or with a faulty one, first look in the tracker for issues this breakdown already created, and take them into the record.

For each remaining ticket, in number order (blockers first, so that each can name real identifiers):

1. Create one issue: the ticket's title, and this body:

```
## Parent

<the issue `parent`; leave this section out when `parent` is empty>

## What to build

<`delivers`, as it is>

## Acceptance criteria

- [ ] <each of `criteria`>

## Blocked by

- <each blocking issue's identifier, or "None (can start immediately)">
```

   Leave the section `## Blocked by` out when `nativeBlocking` is true.
2. When `nativeBlocking` is true, set each blocker with the tracker's native blocking relationship.
3. When `parent` is not empty, make the issue a sub-issue of it.
4. Apply the label `readyLabel`.

Do NOT close or modify the parent issue: no edit, comment, label or state change on it.

When the tracker refuses an operation, stop there: do not delete or roll back anything, and do not go on with later tickets.

Return the variables:
- `event`: `published` when every ticket has its issue, else `halted`;
- `published`: one record per ticket published so far, those recorded before included: `number`, `issue` (its identifier as the tracker names it, `#13`), `blockedBy` (the identifiers of its blocking issues), `edges` (`native`, `text`, or `none` when it has no blockers), `label`, `parent` (exactly the value of `parent`, empty when there is none); an empty list when nothing was published;
- `problem`: only when `halted`, the ticket it stopped at and the tracker's error, without a final period.
