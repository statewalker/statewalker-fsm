Read the `request` variable, the maintainer's words, and say which kind of request it is. Do not act on it.

- `listAsked`: it asks for a list. Return `view`: `attention` for "anything that needs my attention", or the one state role asked about ("what's ready for agents to pick up?" is `ready-for-agent`).
- `itemAsked`: it names one issue or pull request to look at, without a state to apply ("let's look at #42").
- `moveAsked`: it names an item and the state to apply ("move #42 to ready-for-agent"). Return `target`, the state. For wontfix, return `wontfix-implemented` when the request says the behaviour already exists, else `wontfix-rejected`.
- `unmatched`: none of these.

Return the variables: `event`, one of the four; `item`, the number named, else 0; `target`, empty unless `moveAsked`; `view`, empty unless `listAsked`.
