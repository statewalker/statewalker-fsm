Read the variable `request`: a maintainer's words to the triage of their issue tracker. Do not act on it, only say what it asks for.

Return the variable `event`:

- `listAsked`: they want to see items. Return `query`: `attention` when they ask what needs them ("Show me anything that needs my attention"), or the one state role whose items they ask for ("What's ready for agents to pick up?" is `ready-for-agent`).
- `itemNamed`: they want to look at one issue or pull request ("Let's look at #42"). Return `item`, as `#42`.
- `moveAsked`: they name the state role one item is to have ("Move #42 to ready-for-agent"). Return `item`, as `#42`, and `targetState`, the role.
- `unmatched`: the request is none of these. Never guess an item or a role it does not name.
