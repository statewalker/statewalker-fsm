Read `request` and, when present, `clarification` (the latest line wins where they differ). Decide which of these it is:

- **A list** ("Show me anything that needs my attention", "What's ready for agents to pick up?"): `event` `listAsked`, `query` `attention` or `readyForAgent`.
- **One issue or PR** ("Let's look at #42", "Move #42 to ready-for-agent"): `event` `itemNamed`, `itemRef` as the maintainer names it (`#42`, or a URL). When they ask to move it to a state role, `target` is that role: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`. A request only to look at or triage it leaves `target` empty.
- **Anything you cannot place**, several items at once included (a run takes one): `event` `unclear`, `question` the one question that would settle it.

Return all of `event`, `query`, `itemRef`, `target` and `question` every time, those that do not apply as an empty string.
