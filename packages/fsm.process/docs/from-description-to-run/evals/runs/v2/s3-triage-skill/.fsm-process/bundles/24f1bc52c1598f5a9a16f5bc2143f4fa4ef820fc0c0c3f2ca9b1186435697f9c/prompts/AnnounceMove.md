Read `item.md`, `itemRef`, `itemTitle`, `itemWasClosed`, `stateRoles`, `categoryRoles`, `currentState`, `requestedState`, `category`, `moveIsUnusual`, `wontfixReason`, `implementedAt`, `briefWanted` (when there), `directionNote` (when there).

Write one message to the maintainer with everything that is about to be done:

- the roles applied (`requestedState` and `category`) and every other state or category role removed;
- the comment that will be posted, or that none will be: a brief for `ready-for-human`, and for `ready-for-agent` when `briefWanted`; triage notes for `needs-info`; a closing comment for `wontfix`; for `needs-triage` a comment only if there is partial progress;
- for `wontfix`, the close and, for a rejected enhancement, the record in `.out-of-scope/`.

When `moveIsUnusual`, flag it in this message as an unusual move, from `currentState` to `requestedState`. Change nothing.

Return:

- `plannedActions`: the message, in Markdown, ending with the question whether to go ahead.
- `event`, one of:
  - `moveAnnounced`: the message is written.
