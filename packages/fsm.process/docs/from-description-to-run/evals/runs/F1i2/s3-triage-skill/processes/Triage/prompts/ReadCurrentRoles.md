Read the roles the item `itemRef` carries now. Change nothing on the tracker.

Read its labels from the tracker described by `tracker`. Map each label back to its canonical role
through `labels` (canonical role to the tracker's label string). Labels that map to no role are left
out.

Return `event`: `read`, `categoryRoles` (`bug`, `enhancement`) and `stateRoles` (`needs-triage`,
`needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). List every role found, conflicting
ones included; return an empty list when there is none.
