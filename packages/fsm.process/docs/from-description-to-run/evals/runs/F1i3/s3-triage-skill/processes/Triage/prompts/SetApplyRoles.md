Set the item's roles in the tracker, and close it when the decided state is `wontfix`.

The `item` variable gives the number and whether it is an issue or a PR; the `tracker` variable names
the repository (use its CLI; `gh` for GitHub). The `labels` variable maps each canonical role to the
tracker's label string.

The item must end with exactly one category label, that of `decision.category` (`bug` or
`enhancement`), and exactly one state label, that of `decision.state`. Remove any other category or
state label of the mapping; leave all other labels alone.

When `decision.state` is `wontfix`, close the item (never merge a PR). Otherwise it must be open:
reopen it if it is closed. Post no comment.

Read the item back afterwards. Return `event`: `applied`, or `failed` when the tracker refused a
change; `labelsNow`: every label now on the item; `closed`: whether it is now closed.
