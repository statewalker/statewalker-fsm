The maintainer invoked `/triage` and described what they want in `request`. Decide which of four things they ask for:

- `attention`: show what needs their attention ("Show me anything that needs my attention").
- `item`: triage one issue or PR ("Let's look at #42"); `item` is `#42`.
- `override`: move one item straight to a state ("Move #42 to ready-for-agent"); `item` is `#42`, `overrideTo` is the state role, one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- `ready`: list what is ready for agents to pick up ("What's ready for agents to pick up?").

Return `mode`, and `item` and `overrideTo` (`""` when the mode does not use them). When the request asks for none of these, or names no item where one is needed, return nothing.
