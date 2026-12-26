Read `item.md`, `settledState`, `category`, `wontfixReason`, `briefWanted` (when there), `plannedActions` (when there), `updatedPicture` (when there), `priorRejections` (when there), `verificationReport` (when there), `grillingDecisions` (when there).

Name the kind from the settled outcome; do not question it and change nothing:

- `ready-for-agent`: `ready-for-agent-with-brief`, or `ready-for-agent-without-brief` only when `briefWanted` is false;
- `wontfix`: `wontfix-implemented` when `wontfixReason` is `implemented`, else `wontfix-rejected-bug` or `wontfix-rejected-enhancement` by `category`;
- `ready-for-human`, `needs-info`, `needs-triage`: the state itself.

Return:

- `outcomeKind`: one of the kinds above.
- `progressToPost`: for `needs-triage`, what this session established that is not on the item yet; when `plannedActions` is there, only if it announced a comment. Else `""`.
- `earlierRecords`: for `ready-for-agent` and `ready-for-human`, the `.out-of-scope/` records in `priorRejections` and those the item's own comments link to, as paths. Else `[]`.
- `event`, one of:
  - `briefNeeded`: `ready-for-agent-with-brief` or `ready-for-human`.
  - `notesNeeded`: `needs-info`.
  - `recordNeeded`: `wontfix-rejected-enhancement`.
  - `closingCommentNeeded`: `wontfix-implemented` or `wontfix-rejected-bug`.
  - `progressNeeded`: `needs-triage` with progress to post.
  - `noCommentNeeded`: `ready-for-agent-without-brief`, or `needs-triage` without progress to post.
