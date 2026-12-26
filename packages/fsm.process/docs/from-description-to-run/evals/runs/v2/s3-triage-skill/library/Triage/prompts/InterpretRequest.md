Read `request`.

Decide what the maintainer asks for: what needs attention (`attention-list`), what is ready for agents to pick up (`ready-for-agent-list`), a look at one issue or PR (`look-at-item`), or putting one issue or PR in a state directly (`move-item`). Anything else is `other`. Change nothing.

Return:

- `requestKind`: `attention-list`, `ready-for-agent-list`, `look-at-item`, `move-item` or `other`.
- `itemNamed`: the one item exactly as named (`#42`), else `""`.
- `requestedState`: for `move-item` the state role asked for (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), else `""`.
- `maintainerMessage`: with `notHandled`, that triage does not handle this request and why (what is missing, when it names no single item or no state role), and that nothing was changed.
- `event`, one of:
  - `listAsked`: one of the two lists is asked for.
  - `itemNamed`: exactly one item is named to look at, or exactly one item with one of the five state roles to move it to.
  - `notHandled`: none of the four kinds, or the item or state role its kind needs is not named.
