Apply the decision to the item in `itemRef` on the tracker that `tracker` describes, with its command
line tool, run from `repoDir`.

1. When `hasComment` is true, post the content of `comment.md` unchanged as a comment on the item. If
   that comment is already there (you are being sent back), do not post it again.
2. Set the labels: add `labels[decision.category]` and `labels[decision.state]`, and remove every
   other label that `labels` maps to a role. Leave labels that are not role labels alone.
3. When `decision.state` is `wontfix`, close the item after the comment is posted (close a PR without
   merging it).

Then read the item back from the tracker. Return `labelsAfter` (all its labels; when the only ones are
the two in `wantedLabels`, list them in that order), `closed`,
`commentUrl` (when you posted a comment) and `event`: `decisionApplied`. Report what the tracker shows, not
what you intended.
