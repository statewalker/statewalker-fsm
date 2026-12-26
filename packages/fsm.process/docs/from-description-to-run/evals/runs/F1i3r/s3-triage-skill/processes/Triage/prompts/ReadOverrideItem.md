Read the item `item` from the tracker that `trackerConfig.tracker` names (name the project in every
command; `repository` is its checkout): its labels, body and comments. Change nothing.

`trackerConfig.labels` maps each canonical role to the label string the tracker uses. Return:

- `currentStates`: every canonical state role whose label the item carries now (`needs-triage`,
  `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), an empty list when it has none.
  List all of them when they conflict.
- `category`: `bug` or `enhancement`, from the item's category label. When it has none, or both,
  choose the one its content fits.
- `event`: `itemRead`.

When the item cannot be read, return nothing.
