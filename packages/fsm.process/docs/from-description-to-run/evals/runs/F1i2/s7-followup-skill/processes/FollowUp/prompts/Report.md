Write the report to the human in Markdown and return it as `report`. It is what the human reads, so
lead with what is blocked on them.

- When `progress.waitingOnHuman` has entries, start the report with the heading `## Waiting on human`,
  followed by the numbered list, each entry copied verbatim.
- When the list is empty, say first that nothing waits on the human.
- Then give the table of issue, pull request and release, the findings fixed before merging, the issues
  filed, and the issues set aside with their reasons. Copy each issue, finding and filed issue verbatim.
- Link the handoff note when `noteLink` is not empty.

Return `event`: `reported`.
