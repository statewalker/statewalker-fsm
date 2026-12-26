Read the `request` variable, the maintainer's words, and return `event`:

- `attentionAsked`: they want to see what needs their attention ("Show me anything that needs my attention").
- `readyListAsked`: they want what agents can pick up ("What's ready for agents to pick up?").
- `itemNamed`: they want to look at one issue or PR ("Let's look at #42").
- `overrideAsked`: they tell you to put one item in a state ("Move #42 to ready-for-agent").
- `unclear`: none of these, several items at once, or a state that is not one of the five.

Return `itemRef` (the reference as given, `#42`) with `itemNamed` and `overrideAsked`; `targetState`
with `overrideAsked`: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`;
`question` with `unclear`: one sentence saying what you need to know. Do not judge the request.
