Read the `request` variable, and `clarification` when it is there: what the maintainer added later wins over what they asked first. Say what they want. Do not look at the tracker.

- "Show me anything that needs my attention": `event` `showAsked`, `view` `attention`.
- "What's ready for agents to pick up?": `event` `showAsked`, `view` the state role meant, here `ready-for-agent`.
- "Let's look at #42" (an issue or a pull request): `event` `itemNamed`, `item` `#42`.
- "Move #42 to ready-for-agent": `event` `itemNamed`, `item` `#42`, `targetState` `ready-for-agent`. When they order `wontfix` and their words say why, `why` is `implemented` (it already exists) or `rejected`.
- Neither a list nor one item can be told: `event` `unclear`, `question` the one question to ask them.

Return every variable on every call: `event`, `view`, `item`, `targetState`, `why` and `question`, empty (`""`) where it does not apply.
