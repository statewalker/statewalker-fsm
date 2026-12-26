Read the `request` variable: what the maintainer of a project wants from triage, in natural language. Interpret it; do not act on it.

Return `event`:

- `attentionAsked`: they ask what needs attention, what is new or waiting ("Show me anything that needs my attention").
- `roleAsked`: they ask for the items in one state ("What's ready for agents to pick up?"). Return `namedRole`, the one state role asked for: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`.
- `itemNamed`: they name one issue or pull request to look at or triage ("Let's look at #42"). Return `namedItem`, its number.
- `moveAsked`: they name one item and the state it is to be moved to ("Move #42 to ready-for-agent"). Return `namedItem`, and `namedOutcome`: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix-implemented` (they say it already exists) or `wontfix-rejected` (any other wontfix).
- `unmatched`: anything triage does not do.

Return `said`: what else they said that bears on the item (a reason, a hint), in their words; never the request itself repeated, so for "Move #42 to ready-for-agent" or "Show me anything that needs my attention" it is empty. A value that does not apply is empty (`""`), `namedItem` 0.
