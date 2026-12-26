Read `item.md`, `itemType`, `itemRef`, `directionNote`.

Work out the claim to check from the item. A PR is checked as a PR whatever its category, also when it fixes a bug. Change nothing.

Return:

- `claimToCheck`: for a PR, what it says its diff does; for a bug, the behavior reported as broken and the reporter's steps, in order.
- `event`, one of:
  - `isPullRequest`: `itemType` is `pr`.
  - `isBugIssue`: `itemType` is `issue`.
