Interpret the maintainer's `request`. Read only the request (with `labels`, to recognise a tracker label
string as its canonical role). Do not query the tracker or change anything.

Return `event`, one of:

- `itemNamed`: the request is about one item ("Let's look at #42", "Move #42 to ready-for-agent").
  Return `ref`. Return `move` too only when the request asks to move that item straight to a state
  ("close #7 as wontfix, we will not do this"): `move.state` is the canonical state; add `category`,
  `wontfixReason` (`alreadyImplemented` or `rejected`) and `note` (the maintainer's own wording for the
  comment) only when the request gives them. Omit `move` when the request asks to look at the item, or
  asks to change it without saying which state it goes to.
- `listAsked`: any other request, including one that names no single item ("Show me anything that
  needs my attention"). When it asks about one state ("What's ready for agents to pick up?"), return
  `listState` with that canonical state (`unlabeled` for never triaged items); otherwise omit it.

`ref` is the reference as the maintainer wrote it (`#42`, a URL, or the words that describe the item).
