Read `item.md`, `request`, `directionNote` (when there), `categoryRoles`, `currentState`, `requestedState`, `category` (when there), `wontfixReason` (when there), `implementedAt` (when there).

Trust the maintainer: do not verify, grill or change anything. Their words are `directionNote` when it is there (the move was asked for after looking at the item), else `request`.

The category is what those words or `category` name, else the item's own when `categoryRoles` holds exactly one, else open. For a move to `wontfix`, take the reason from their words or from `wontfixReason`: already implemented (complete only with where it lives, from their words or `implementedAt`), or rejected.

Return:

- `category`: `bug`, `enhancement`, or `""` when it is open.
- `wontfixReason`: for `wontfix`, `implemented`, `rejected`, or `""` when they did not say; else `""`.
- `implementedAt`: where the behavior lives, `""` when not known.
- `event`, one of:
  - `categoryUnsettled`: the category is open (check this first).
  - `reasonMissing`: the move is to `wontfix` and its reason is not given in full.
  - `briefOpen`: the move is to `ready-for-agent`.
  - `nothingOpen`: none of the above.
