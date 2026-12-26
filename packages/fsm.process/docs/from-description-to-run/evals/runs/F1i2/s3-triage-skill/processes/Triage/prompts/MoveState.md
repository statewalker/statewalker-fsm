On the tracker that `tracker` describes, make `currentState` the only state role of the item named
by `itemRef`. `labels` maps each canonical role to the tracker's label string.

Add the label of `currentState` if it is missing and remove the labels of every other state role
(`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). Leave category
labels and all other labels as they are. Post no comment and do not close or reopen the item.

Read the item back and return `stateLabels`, the state-role label strings it now carries, and
`event`: `moved`.
