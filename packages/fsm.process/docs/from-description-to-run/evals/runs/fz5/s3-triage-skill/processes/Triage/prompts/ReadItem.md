Read the whole issue or PR `itemRef` (`itemType` says which); both come from `read_data`. Change nothing in the tracker.

Return:

- `issueContext`: a Markdown record with the headings `## Body`, `## Comments` (all of them, with author and date), `## Labels`, `## Author` and `## Dates` (created, updated), and for a PR `## Diff` (the full diff). A part with nothing in it says so.
- `stateRoles`: the canonical state roles its labels stand for, all of them even when they conflict; empty when there is none
- `hasPriorNotes`: true when a comment of an earlier triage session has the heading `## Triage Notes`
- `event`: `itemRead`

## The tracker

- Read `checkout`, `repository`, `issueTracker`, `trackerConfig` and `labelMapping` with `read_data`. `trackerConfig` wins over `issueTracker` when it names another tracker, and says how that one is reached.
- On GitHub use `gh --repo <repository>`; when `repository` is empty, take owner/name from the remote of `checkout` (`git -C <checkout> remote get-url origin`).
- `labelMapping` gives the tracker's label string of each canonical role. Look labels up by those strings; return the canonical names.

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest.

Done when `issueContext` has every heading above and `stateRoles` lists each state role the item carries.
