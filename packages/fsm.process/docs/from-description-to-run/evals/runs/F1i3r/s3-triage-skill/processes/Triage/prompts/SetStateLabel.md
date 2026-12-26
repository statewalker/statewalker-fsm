On the tracker that `trackerConfig.tracker` describes, give the item named by `item` the label that
`trackerConfig.labels` maps the role `currentState` to, and remove every other state-role label
(`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`, each by its mapped
string). Keep all other labels. Post no comment and do not close the item.

Then read the item's labels back and return:

- the variable `currentLabels`: every label string the item now carries;
- the variable `stateRoles`: the canonical name of each state role among them;
- the variable `event`: `labelled`.

If the labels cannot be changed, return what the item carries, not what was asked for.
