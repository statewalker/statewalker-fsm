Put the item of the `item` variable into evaluation on the tracker: add the label `labels["needs-triage"]`
and, if the item carries `labels["needs-info"]`, remove that one. Change nothing else: no comment, no
other label, no close.

Reach the tracker the way `trackerConfig.access` says, naming the repository `trackerConfig.repo` in
every command (for `gh`: `gh issue edit` or, when `item.kind` is `pr`, `gh pr edit`, with `-R <repo>`).

Then read the item's labels back from the tracker. Return `labelsNow`: every label it carries, as the
tracker shows them, and `event`: `labelled`. If the tracker cannot be reached, return nothing.
