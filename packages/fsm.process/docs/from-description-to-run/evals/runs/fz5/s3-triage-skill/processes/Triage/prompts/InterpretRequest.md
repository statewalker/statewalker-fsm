Interpret what the maintainer asks in `request` (read it with `read_data`). Change nothing in the tracker.

- `requestKind`: `list` when they ask what there is ("Show me anything that needs my attention", "What's ready for agents to pick up?"); `item` when they want to look at one issue or PR ("Let's look at #42"); `override` when they name the state role an item is to have ("Move #42 to ready-for-agent").
- `prsInScope`: true when the tracker config says external pull requests are a request surface; false otherwise.
- For `item` and `override`: `itemRef` (as `#42`) and `itemType` (`issue` or `pr`). Resolve a bare number as the tracker config says, and check in the tracker which of the two it is. A PR named explicitly is always accepted, whoever wrote it.
- For `override`: `targetRole`, the canonical state role: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`.

Return these and `event`: `interpreted`. `itemRef`, `itemType` and `targetRole` are empty strings when they do not apply.

## The tracker

- Read `checkout`, `repository`, `issueTracker`, `trackerConfig` and `labelMapping` with `read_data`. `trackerConfig` wins over `issueTracker` when it names another tracker, and says how that one is reached.
- On GitHub use `gh --repo <repository>`; when `repository` is empty, take owner/name from the remote of `checkout` (`git -C <checkout> remote get-url origin`).
- `labelMapping` gives the tracker's label string of each canonical role. Look labels up by those strings; return the canonical names.

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest.

Done when `requestKind` and `prsInScope` are set, an item or an override has `itemRef` and `itemType`, and an override has `targetRole`.
