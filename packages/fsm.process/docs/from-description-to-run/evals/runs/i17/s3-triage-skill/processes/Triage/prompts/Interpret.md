Read the variable `request` with `read_data`: what the maintainer asked `/triage` for, in their own words.

Decide which of these it asks for:

- `attention`: what needs the maintainer's attention ("Show me anything that needs my attention").
- `ready`: what is ready for agents to pick up.
- `triage`: look at one issue or PR ("Let's look at #42").
- `override`: move one item to a named state ("Move #42 to ready-for-agent"). The state is one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- `unmatched`: none of these.

Return the variable `mode`: one of those five bare words. For `triage` and `override`, return `itemRef`: the item's bare number (`42`, no `#`). For `override`, return `targetState`: the bare state role. Do not look anything up: the request alone decides.
