Read the variable `request`, the maintainer's words, and interpret it. Do not act on it yet.

Return:

- `requestKind`: `show` when they ask for a list ("Show me anything that needs my attention", "What's ready for agents to pick up?"); `override` when they ask to move an item directly to a state ("Move #42 to ready-for-agent"); `triage` when they want to look at an item ("Let's look at #42").
- `itemNumber`: the number of the issue or PR named, 0 when none is.
- `listRole`: for a list of the items in one state, that role (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`); `""` for what needs attention, and for the other kinds.
- `requestedState`: for an override, the state asked for; `""` otherwise.
- `event`: `interpreted`.

If the request fits none of the three kinds, or names no item where one is needed, do not guess: return nothing and stop.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when `requestKind` is one of the three, with the item's number for `triage` and `override`, and the state asked for in an override.
