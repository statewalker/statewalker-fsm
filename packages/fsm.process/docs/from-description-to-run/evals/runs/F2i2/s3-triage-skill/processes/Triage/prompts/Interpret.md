Read the variable `request` with `read_data`: a maintainer's words to the triage of an issue tracker.

Return through `submit_outputs`:

- `event`: what the maintainer wants. "Show me anything that needs my attention" is `attention`; "What's ready for agents to pick up?" is `ready`; "Let's look at #42" is `item`; "Move #42 to ready-for-agent" is `override`. Anything triage does not do is `unmatched`.
- `requestedItem`: the issue or PR named, as `#` and its number (`#42`), whatever way it was written; empty when none is named. `item` and `override` need one: without it the request is `unmatched`.
- `requestedState`: for `override` the state it moves to, one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`; empty otherwise.

Do not look anything up and do not judge whether the request is a good idea.
