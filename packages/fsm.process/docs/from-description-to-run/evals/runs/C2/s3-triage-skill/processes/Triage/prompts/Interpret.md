Read `request`, the maintainer's words, and decide what they want. Do not act on it.

- `attention`: they ask what needs their attention ("Show me anything that needs my attention").
- `lookup`: they ask another question about the tracker's items ("What's ready for agents to pick up?").
- `named`: they name an issue or PR. Return `item` and `mode`: `triage` when it is to be looked at ("Let's look at #42"); `override` when they say which state to move it to ("Move #42 to ready-for-agent"), then also `outcome`, the canonical state named. For wontfix, `outcome` is `wontfix-implemented` or `wontfix-rejected` only when the request says why, else `wontfix`.
- `unmatched`: none of these.

With `named`, also return `direction`: everything the request says beyond the item and the state (the reason, questions for the reporter, notes for the brief), in the maintainer's own words; `""` when it says nothing more. "Move #51 to wontfix, we will not take crypto" gives `wontfix-rejected` and `We will not take crypto.` Add nothing they did not say.

Return `item` as `#<number>`, leaving out any URL. Return `event`, the one that fits.
