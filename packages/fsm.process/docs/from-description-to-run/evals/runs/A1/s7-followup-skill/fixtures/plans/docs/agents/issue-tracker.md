# The issue tracker, for agents

The tracker is GitHub issues, through the `gh` CLI. Name the repository in every command (`-R owner/name`).

## Claims

- To claim an issue, comment `Claimed by followup-agent on branch <branch>`.
- A claim is live for 24 hours, or while a pull request for the issue is open. `Released` in a later comment ends it.
- One live claim per issue: the first comment wins.

## Duplicates and deferred bugs

- A duplicate has a comment `Duplicate of #n`.
- A deferred bug is an open issue with the label `deferred`.

## Checkpoints

- On the root ticket, a comment starting `Progress:` with the table issue, pull request, release.
- What waits on a person is a line starting `Waiting on human:` with the exact steps.
- A ticket waiting on a person gets the label `ready-for-human`. A Wayfinder ticket, one whose title starts with `Wayfinder:`, takes no triage label: comment on it instead.
