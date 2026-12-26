Read `request`, what the maintainer asked for. When `clarification` is given, it is what they said
when asked again: read it together with `request`, and follow it where the two differ.

Return `event`, one of:

- `attention`: they want to see what needs their attention.
- `roleListing`: they want the items with one state role ("What's ready for agents to pick up?" is
  `ready-for-agent`). Return `role`.
- `itemNamed`: they want to look at one issue or PR. Return `number`, digits only, without `#`.
- `overrideAsked`: they say which state role one item goes to ("Move #42 to ready-for-agent").
  Return `number` and `role`. For a move to `wontfix`, return `because` only when they say why:
  `already-implemented` when the change exists already, `rejected` when they do not want it.
- `unclear`: none of these fits, or the number or the role is missing. Return `unclearPart`, one
  sentence saying what is unclear.

`role` is a canonical name: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` or
`wontfix`. `labels` gives the tracker's own strings: translate one of them to its canonical name.
