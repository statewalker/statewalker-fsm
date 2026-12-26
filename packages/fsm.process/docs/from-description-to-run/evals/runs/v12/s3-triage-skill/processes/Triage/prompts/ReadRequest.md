Interpret what the maintainer asked for. Read `maintainerRequest` with `read_data`.

The four actions, with an example of each:

- `attention`: "Show me anything that needs my attention".
- `triage`: "Let's look at #42" (issue or PR).
- `override`: "Move #42 to ready-for-agent".
- `readyList`: "What's ready for agents to pick up?".

Return `request`:

- `action`: one of the four; `unclear` only when no reasonable reading fits any of them.
- `item`: for `triage` and `override`, the issue or PR as named; otherwise an empty string.
- `role`: for `override`, the state role asked for (`needs-triage`, `needs-info`,
  `ready-for-agent`, `ready-for-human`, `wontfix`); otherwise `none`.
- `reason`: for an override to `wontfix` whose request says why, `alreadyImplemented` or
  `rejected`; otherwise `none`.

A request to triage or move an item without saying which one is `unclear`.

Return `event`: `attentionAsked` (attention), `readyListAsked` (readyList), `itemAsked` (triage,
override) or `requestUnclear` (unclear).

On a send-back, change only what `## How the previous visit ended` names.

Done when request names the action with what the maintainer gave for it.
