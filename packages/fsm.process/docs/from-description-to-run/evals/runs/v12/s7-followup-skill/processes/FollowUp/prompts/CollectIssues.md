# Collect the issues

The inputs are shown under "Where this state sits" (`read_data` for a variable).

1. Before anything else, read the four process documents in the session's root repository, at the paths `processReadmeDoc`, `mergingDoc`, `preventionDoc` and `issueTrackerDoc` give (`Read`). They govern the whole run; do not repeat or edit them.
2. Start from `request`, what the human named:
   - **A root ticket**: read the ticket and every one of its comments (the `gh` CLI or the session's GitHub tools, `Bash`). List each follow-up issue the comments link. Record the ticket's reference.
   - **A list of references**: list each reference of the list. There is no root ticket.
3. List every issue once. Do not drop an issue because it looks closed, claimed or duplicated: each one is checked next.

Only read the tracker: claim, comment and change nothing. If the documents or the ticket cannot be read, the work has failed; do not return a partial list.

## Outputs

A reference `owner/repo#n` is returned in parts: `owner`, `repo` (the repository's name alone) and `number` (the whole number `n`).

- `foundIssues`: one entry per issue, none twice. For a named list, spell `owner` and `repo` as `request` does, and add no issue the request does not name. It is empty only when a root ticket's comments link no follow-up issue.
- `rootRef`: a list holding the one root ticket, in the same parts; an empty list when the human gave a list of references.
- `event`: `collected`.

## How the previous visit ended

When the previous list was sent back, change only what the reason names.

Done when `foundIssues` holds every follow-up issue linked from the comments of the named root ticket, or every reference of the named list, and `rootRef` holds the root ticket when one was named.
