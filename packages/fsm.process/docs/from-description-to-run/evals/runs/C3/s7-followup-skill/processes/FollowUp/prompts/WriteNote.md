Write the handoff note `noteReason` asks for. Keep it to what the next session needs to continue, and link what the pull requests and issues already say. Write it to `handoff-note.md` with these headings:

```
# Handoff: <subject>

## Issues, pull requests, releases
<table: issue, pull request, release>

## Findings fixed before merging
<one line per entry of findingsFixed, with its pull request>

## Issues filed
<every reference in a filed list; "None." when empty>

## Waiting on human
<a numbered list, each item with its exact steps; "None." when nothing waits>
```

The facts are in `laneResults`, `waitingRest`, `waitingAccess`, `releaseResults` and `setAside`.

Then copy it into the `handoffs/` folder of its subject in `rootRepo`, commit it on the branch of this session's root pull request and push; open that pull request when there is none. Return `notePath` (its path in the repository) and `noteCommit` (40 hexadecimal characters). When `rootTicket` is not empty, comment one line on it linking the note and return the comment's link as `noteLink`; else return `""`.

When you are sent back, correct the file and commit again only if its text changed; never comment twice.
