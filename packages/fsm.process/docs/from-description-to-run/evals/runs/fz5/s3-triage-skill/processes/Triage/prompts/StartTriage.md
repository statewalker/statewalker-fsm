Mark the item `itemRef` (`itemType`) as being evaluated: in the tracker, the label of `needs-triage` becomes its only state label. Remove any other state label; leave its category labels and every other label alone. Post no comment.

Return:

- `trackerRoles`: the canonical state roles the item carries now, read back from the tracker
- `event`: `started`

## The tracker

- Read `checkout`, `repository`, `issueTracker`, `trackerConfig` and `labelMapping` with `read_data`. `trackerConfig` wins over `issueTracker` when it names another tracker, and says how that one is reached.
- On GitHub use `gh --repo <repository>`; when `repository` is empty, take owner/name from the remote of `checkout` (`git -C <checkout> remote get-url origin`).
- `labelMapping` gives the tracker's label string of each canonical role. Look labels up by those strings; return the canonical names.
- Change nothing in the tracker but what this step asks. After writing, read the item back and return what it carries, not what you intended.

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest.

Done when `trackerRoles`, read back, is exactly `needs-triage`.
