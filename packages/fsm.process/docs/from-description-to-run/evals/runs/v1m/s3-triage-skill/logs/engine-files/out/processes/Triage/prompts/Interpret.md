Read the variable `requestText` with `read_data`, and `rephrased` if it is set. When `rephrased` is set, it is the maintainer's latest wording: interpret it, not `requestText`.

Decide what the maintainer asks for. Typical requests are examples only, so first try to understand any wording:

- "Show me anything that needs my attention": `event` = `attentionAsked`.
- "What's ready for agents to pick up?": `event` = `readyAsked`.
- "Let's look at #42" (an issue or a PR): `event` = `chosen`, `number` = `42`, `targetRole` empty.
- "Move #42 to ready-for-agent": `event` = `chosen`, `number` = `42`, `targetRole` = `ready-for-agent`.
- Only when it still cannot be understood: `event` = `unclear`. A request to act on an item without saying which one is also `unclear`.

Return `event`, `number` and `targetRole` every time:

- `number`: the number of the item named, without `#`; empty when none is named.
- `targetRole`: set only when the maintainer asks to move the item to a state role, one of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`; else empty. A request to triage or look at an item names no target role.

When the previous visit was sent back, change only what the reason names.

Done when `event` says what is asked, with the item and the target role the request names.
