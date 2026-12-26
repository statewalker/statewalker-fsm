Read the labels and comments of the item named by `item` (its `kind`, `issue` or `pr`, and its
`number`) on the tracker that `trackerConfig.tracker` describes. Change nothing on the tracker.

`trackerConfig.labels` maps each canonical role to the label string the tracker uses. A state role is
one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.

Return:

- the variable `currentLabels`: every label string the item carries;
- the variable `stateRoles`: the canonical name of each state role among those labels (`[]` when
  there is none, all of them when several conflict);
- the variable `reporterReplied`: `true` when the reporter commented or edited the item after the
  latest triage notes (a comment headed `## Triage Notes`), `false` when they did not or there are
  no notes;
- the variable `event`: `labelsRead`.

If the item cannot be read, return no variables.
