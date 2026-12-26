Report to the human.

Read with `read_data`: `laneResults`, `setAsideIssues`, `orderedLanes`, `missingBriefs`, `rootTicket`,
and, when they exist, `waitingList`, `notePath`, `rootPullRequest`. When `rootTicket` is not empty, Read
`progress-comment.md` and report the same as it holds. When it is empty, no ticket was written: build the
report from the variables alone.

The waiting list holds every issue, pull request or release that `laneResults` shows waiting on human,
with its exact steps. When `missingBriefs` is not empty, nothing was claimed or started: list every issue
of `orderedLanes` as waiting on human, with the step to supply the named brief file and run again. With a
`waitingList`, keep its order, naming each `item` word for word.

Write `report.md`, in this order:

1. `## Waiting on human` as the first line: what is blocked on the human, as a numbered list with the
   exact steps. Say "Nothing is waiting on you." when nothing is.
2. `## Progress`: a table of issue → pull request → release (a header row even when it has no other row).
3. `## Findings fixed before merging`.
4. `## Issues filed`: every issue filed along the way.
5. `## Set aside`: each entry of `setAsideIssues`, with its issue and its reason word for word.
6. `## Releases`: each repository's release with its versions, or what waits. A repository that had no
   version pull request had no release: say so.

Say "None." in a section with nothing to list. When a handoff note exists, link it (`notePath`,
`rootPullRequest`).

Return `event`: `handedOff`. Give the report's content in your final message too.

When the previous visit was sent back, change only what the reason names.

Done when the human has the report leading with what is blocked on them.
