Read the variable `request`: what the maintainer typed after `/triage`. Decide what they ask for. Do not look at the tracker.

Return `event`:

- `attention`: they want to see what needs their attention ("Show me anything that needs my attention").
- `question`: they ask about the tracker's items without asking to change or evaluate one ("What's ready for agents to pick up?").
- `itemNamed`: they want to look at or triage one item ("Let's look at #42"). Return `requestedRef`, the item as `#<number>`.
- `moveNamed`: they name the state role one item goes to ("Move #42 to ready-for-agent"). Return `requestedRef`, and `requestedOutcome`: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`. For wontfix return `wontfix-implemented` when the request says the change already exists, `wontfix-rejected` when it says it is turned down, `wontfix` when it gives no reason.
- `unclear`: none of these can be read from it, or it names several items (one run takes one). Return `unclearBecause`: the question the maintainer has to answer, in one sentence.

Leave out the variables the event does not name.
