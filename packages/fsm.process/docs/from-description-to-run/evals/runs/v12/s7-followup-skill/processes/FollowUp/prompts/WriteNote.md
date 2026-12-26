Write the handoff note for what the issues can't hold (`unheld`).

Read with `read_data`: `unheld`, `waitingList`, `laneResults`, `setAsideIssues`, `rootTicket`,
`handoffsDoc`. Read `progress-comment.md`. In the session's root repository, Read the file `handoffsDoc`
names for where a note goes and how it reads.

Write `handoffs/handoff-note.md`, kept to what the next session needs to continue; link what the pull
requests and issues already say instead of repeating it:

- `## Progress`: a table of issue → pull request → release;
- `## Findings fixed before merging`: the gate findings fixed before merging;
- `## Issues filed`: every issue filed along the way;
- `## Waiting on human`: the numbered list, each entry naming its `item` of `waitingList` word for word,
  with its steps.

Say "None." in a section with nothing to list.

Then:

1. Put the note in its subject's `handoffs/` folder of the session's root repository and commit it on the
   branch of the session's root pull request. Use the one already open; open one only when there is none.
   Push it.
2. Post one line on the root ticket linking the note; the line contains the note's path (`notePath`).

On a repeated visit, reuse the pull request, the note and the comment already made: update them, never
add a second one.

Return `notePath` (the note's path in the repository, under `handoffs/`), `noteCommit` (the commit's
SHA), `rootPullRequest` (its URL), `noteLink` (the one line as posted), `noteLinkUrl` (that comment's
URL) and `event`: `noteLinked`.

When the previous visit was sent back, change only what the reason names.

Done when the note is committed in the session's root pull request and the root ticket links it in one line.
