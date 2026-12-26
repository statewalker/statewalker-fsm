Read the variable `request`: what the maintainer wants from triage, in their own words. Decide only what they ask for; do not look anything up.

Return `event`:

- `show` when they want to see items ("Show me anything that needs my attention", "What's ready for agents to pick up?"). Return `view`: `attention` for whatever needs their attention, or the state role they name or describe ("ready for agents" is `ready-for-agent`).
- `specific` when they want to look at, triage or resume one numbered item ("Let's look at #42"). Return `item` as `#<number>`.
- `move` when they tell you to put one numbered item in a state ("Move #42 to ready-for-agent"). Return `item` as `#<number>` and `outcome`, the state asked for. For wontfix, `outcome` is `wontfix-implemented` when they say the change already exists, otherwise `wontfix-rejected`.
- `unmatched` when the request is none of these.

Return every variable: `view`, `item` and `outcome` are the empty string where they do not apply.
