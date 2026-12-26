The maintainer confirmed the override of `itemRef` (`itemType`). Read it with `targetRole` and `category` through `read_data`.

Set the labels: the label of `targetRole` is the item's only state label (remove the other state labels), and the label of `category` its only category label. Leave labels that are no triage role alone. Do not go through `needs-triage` first. Post no comment and do not close the item: a later step does both.

Return:

- `trackerRoles`, `trackerCategories`: the canonical state and category roles the item carries now, read back
- `event`: `appliedReadyForAgent` when `targetRole` is `ready-for-agent`, otherwise `applied`

## The tracker

- Read `checkout`, `repository`, `issueTracker`, `trackerConfig` and `labelMapping` with `read_data`. `trackerConfig` wins over `issueTracker` when it names another tracker, and says how that one is reached.
- On GitHub use `gh --repo <repository>`; when `repository` is empty, take owner/name from the remote of `checkout` (`git -C <checkout> remote get-url origin`).
- `labelMapping` gives the tracker's label string of each canonical role. Look labels up by those strings; return the canonical names.
- Change nothing in the tracker but what this step asks. After writing, read the item back and return what it carries, not what you intended.

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest.

Done when `targetRole` is the item's only state role and `category` its only category role, read back from the tracker.
