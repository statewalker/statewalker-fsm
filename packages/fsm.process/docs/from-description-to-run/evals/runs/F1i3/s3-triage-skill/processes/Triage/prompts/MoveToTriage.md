Move the issue or PR named by `item` to the `needs-triage` state role, with the CLI of the tracker
in `tracker`.

`labels` gives the tracker's string for each canonical role. Add the `needs-triage` label and remove
the `needs-info` label when the item carries it. Leave every other label as it is. Post no comment
and do not close or reopen the item.

Then read the item's labels back from the tracker and return in `stateRolesAfter` the canonical
state role of every state label the tracker shows on the item, by the mapping in `labels`.
